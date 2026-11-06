import { readFileSync } from "fs"
import { dirname, join } from "path"
import { fileURLToPath } from "url"
import {
    APIException,
    AppStoreServerAPIClient,
    Environment,
    NotificationTypeV2,
    SignedDataVerifier,
    VerificationException
} from "@apple/app-store-server-library"
import AppError from "../errors/AppError.js"
import { logger } from "../utils/logger.js"
import { sandboxBlocks } from "../utils/appleSubscription.js"

const rootCertificates = [
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../certs/apple/AppleRootCA-G3.cer")),
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../certs/apple/AppleRootCA-G2.cer"))
]

class AppleStoreService {
    constructor() {
        this.clients = new Map()
        this.verifiers = new Map()
    }

    bundleId() {
        const bundleId = process.env.APPLE_IAP_BUNDLE_ID || process.env.APPLE_APP_ID

        if (!bundleId) {
            logger.error("APPLE_IAP_BUNDLE_ID is not set")
            throw AppError.bad_gateway("API Service Error")
        }

        return bundleId
    }

    signingKey() {
        const raw = process.env.APPLE_IAP_PRIVATE_KEY

        if (!raw || !process.env.APPLE_IAP_KEY_ID || !process.env.APPLE_IAP_ISSUER_ID) {
            logger.error("Apple In-App Purchase API credentials are not set")
            throw AppError.bad_gateway("API Service Error")
        }

        return raw.replace(/\\n/g, "\n")
    }

    configuredEnvironment() {
        return process.env.APPLE_IAP_SANDBOX !== "false"
            ? Environment.SANDBOX
            : Environment.PRODUCTION
    }

    appAppleId(environment) {
        if (environment === Environment.SANDBOX) return undefined

        const appAppleId = Number(process.env.APPLE_IAP_APP_APPLE_ID)

        if (!appAppleId) {
            logger.error("APPLE_IAP_APP_APPLE_ID is required when sandbox is off")
            throw AppError.bad_gateway("API Service Error")
        }

        return appAppleId
    }

    client(environment) {
        if (!this.clients.has(environment)) {
            this.clients.set(environment, new AppStoreServerAPIClient(
                this.signingKey(),
                process.env.APPLE_IAP_KEY_ID,
                process.env.APPLE_IAP_ISSUER_ID,
                this.bundleId(),
                environment
            ))
        }

        return this.clients.get(environment)
    }

    verifier(environment) {
        if (!this.verifiers.has(environment)) {
            this.verifiers.set(environment, new SignedDataVerifier(
                rootCertificates,
                true,
                environment,
                this.bundleId(),
                this.appAppleId(environment)
            ))
        }

        return this.verifiers.get(environment)
    }

    peekEnvironment(jws) {
        try {
            const payload = JSON.parse(Buffer.from(jws.split(".")[1], "base64url").toString("utf8"))

            return payload.environment || (payload.data && payload.data.environment) || null
        } catch (err) {
            return null
        }
    }

    mapError(err) {
        if (err instanceof AppError) throw err

        if (err instanceof VerificationException) {
            throw AppError.bad_request("App Store signature could not be verified")
        }

        if (err instanceof APIException) {
            if (err.httpStatusCode === 404) {
                throw AppError.bad_request("App Store transaction was not found")
            }

            if (err.httpStatusCode === 429) {
                throw AppError.too_many_requests("App Store is busy. Try again shortly.")
            }

            if (err.httpStatusCode === 400 || err.httpStatusCode === 401 || err.httpStatusCode === 403) {
                logger.error(`App Store API rejected the request: ${err.httpStatusCode} ${err.apiError || ""}`)
                throw AppError.bad_gateway("API Service Error")
            }

            logger.error(`App Store API request failed: ${err.httpStatusCode} ${err.apiError || ""}`)
            throw AppError.bad_gateway("API Service Error")
        }

        logger.error(`App Store API request failed: ${err.message}`)
        throw AppError.bad_gateway("API Service Error")
    }

    notFound(err) {
        return err instanceof APIException && err.httpStatusCode === 404
    }

    async loadSubscription(transactionId) {
        const environment = this.configuredEnvironment()

        try {
            return await this.loadFromEnvironment(environment, transactionId, false)
        } catch (err) {
            if (environment !== Environment.PRODUCTION || !this.notFound(err)) {
                this.mapError(err)
            }
        }

        try {
            const loaded = await this.loadFromEnvironment(Environment.SANDBOX, transactionId, true)

            logger.warn(`App Store transaction ${transactionId} was found in the sandbox environment`)

            return loaded
        } catch (err) {
            this.mapError(err)
        }
    }

    async loadFromEnvironment(environment, transactionId, sandboxFallback) {
        const info = await this.client(environment).getTransactionInfo(transactionId)
        const transaction = await this.verifier(environment).verifyAndDecodeTransaction(info.signedTransactionInfo)

        if (sandboxFallback ? transaction.environment !== Environment.SANDBOX : sandboxBlocks(transaction.environment)) {
            return { sandboxBlocked: true }
        }

        const originalTransactionId = transaction.originalTransactionId || transactionId
        const statuses = await this.client(environment).getAllSubscriptionStatuses(originalTransactionId)
        const item = this.matchingItem(statuses, originalTransactionId)

        if (!item || !item.signedTransactionInfo) {
            throw AppError.bad_request("App Store subscription status was not found")
        }

        const current = await this.verifier(environment).verifyAndDecodeTransaction(item.signedTransactionInfo)
        const renewal = item.signedRenewalInfo
            ? await this.verifier(environment).verifyAndDecodeRenewalInfo(item.signedRenewalInfo)
            : null

        return {
            sandboxBlocked: false,
            environment: transaction.environment,
            transaction: current,
            renewal,
            status: item.status
        }
    }

    matchingItem(statuses, originalTransactionId) {
        const groups = statuses && statuses.data ? statuses.data : []

        for (const group of groups) {
            for (const item of group.lastTransactions || []) {
                if (item.originalTransactionId === originalTransactionId) return item
            }
        }

        return null
    }

    async decodeTransaction(signedTransactionInfo, environment) {
        try {
            return await this.verifier(environment).verifyAndDecodeTransaction(signedTransactionInfo)
        } catch (err) {
            this.mapError(err)
        }
    }

    async verifyNotification(signedPayload) {
        const peeked = this.peekEnvironment(signedPayload)

        if (!peeked || sandboxBlocks(peeked)) {
            return { sandboxBlocked: true }
        }

        const environment = peeked === Environment.PRODUCTION
            ? Environment.PRODUCTION
            : Environment.SANDBOX

        try {
            const notification = await this.verifier(environment).verifyAndDecodeNotification(signedPayload)

            return {
                sandboxBlocked: false,
                notification
            }
        } catch (err) {
            this.mapError(err)
        }
    }

    isTestNotification(notification) {
        return notification && notification.notificationType === NotificationTypeV2.TEST
    }
}

export default AppleStoreService
