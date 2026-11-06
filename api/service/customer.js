import customerDAO from "../dao/customer.js"
import userDAO from "../dao/user.js"
import taskQueue from "../utils/redisQueryEngine.js"
import redisClient from "../connections/redis.js"
import AppError from "../errors/AppError.js"
import ApiGateway from "../outboundAPI/ApiGateway.js"
import { logger } from "../utils/logger.js"
import {
    sandboxBlocks,
    normalizeGooglePurchase,
    sameGoogleSnapshot,
    canReplaceExistingSubscription,
    subscriptionInForce
} from "../utils/googleSubscription.js"
import {
    normalizeAppleSubscription,
    sameAppleSnapshot
} from "../utils/appleSubscription.js"

const { TasksQueue } = redisClient

async function customerUpdate(data) {
    if (!data.data.customData || !data.data.customData.uuid) {
        throw AppError.bad_request("Custom data absence")
    }

    const user = await userDAO.findUserByUUID(data.data.customData.uuid)

    if (!user.length) {
        throw AppError.conflict("There is no user with such uuid")
    }

    const productName = data.data.items && data.data.items[0] && data.data.items[0].product && data.data.items[0].product.name

    if (productName !== "Premium") {
        logger.warn(`Paddle subscription ${data.data.id} was ignored because the product is ${productName || "missing"}`)

        return {
            message: "Only the Premium plan is accepted.",
            data: user
        }
    }

    const existing = await customerDAO.getAllCustomerInfoById(user[0]["id_user"])

    if (
        (existing[0].billing_provider === "google" || existing[0].billing_provider === "apple")
        && subscriptionInForce(existing[0])
    ) {
        if (data.data.status !== "canceled") {
            await ApiGateway.paddle.cancelSubscriptionImmediately(data.data.id)
        }

        const providerName = existing[0].billing_provider === "apple" ? "App Store" : "Google Play"

        logger.warn(`Paddle subscription ${data.data.id} was canceled because user ${user[0]["id_user"]} already has an ${providerName} subscription`)

        return {
            message: `${providerName} subscription is still in force. Paddle subscription was canceled.`,
            data: user
        }
    }
    
    const customer = await customerDAO.findCustomerById(data.data.customerId)

    if (!existing[0].subscription_id) {
        await taskQueue.publish(
            TasksQueue,
            process.env.TASKS_STREAM_NAME,
            {
                processingFlowType: "addNewCustomer",
                data: JSON.stringify(data),
                id_user: String(user[0]["id_user"])
            }  
        ).catch(err => {
            logger.error("[Redis taskQueue] Error during publishing task to the queue")
            throw err
        })

        logger.info("New customer successfully added to the Queue!")

        return { 
            message: "New customer successfully added to the Queue!",
            data: user
        }
    }
    
    if (
        customer.length &&
        customer[0]["subscription_id"] === data.data.id &&
        customer[0]["subscription_tier"] === data.data.items[0].product.name &&
        customer[0]["subscription_status"] === data.data.status &&
        customer[0]["interval"] === data.data.items[0].price.billingCycle.interval
    ) {
        logger.warn("Customer data is the same. No update")

        return {
            message: "Customer data is the same. No update",
            data: customer
        }
    }
    
    await taskQueue.publish(
        TasksQueue,
        process.env.TASKS_STREAM_NAME,
        {
            processingFlowType: "updateCustomer",
            data: JSON.stringify(data),
            id_user: String(user[0]["id_user"])
        }  
    ).catch(err => {
        logger.error("[Redis taskQueue] Error during publishing task to the queue")
        throw err
    })

    logger.info("Customer successfully added to the Queue for update!")

    return {
        message: "Customer successfully added to the Queue for update!",
        data: customer.length ? customer : user
    }
}

async function getAllCustomerInfo(id_user) {
    const customerInfo = await customerDAO.getAllCustomerInfoById(id_user)

    if (!customerInfo.length) {
        throw AppError.conflict("No user with such id")
    }

    return {
        message: "Customer info",
        data: customerInfo
    }
}

async function getSubscription(subscription_id) {
    const result = await ApiGateway.paddle.getSubscription(subscription_id)
    
    return {
        message: "Subscritpion data",
        data: result
    }
}

async function getCurrentPaymentMethod(subscription_id, customer_id) {
    const result = await ApiGateway.paddle.getCurrentPaymentMethod(subscription_id, customer_id)
    
    return {
        message: "Payment method was found successfully",
        data: result
    }
}

async function getLastYearTransactions(subscription_id, customer_id) {
    const result = await ApiGateway.paddle.getLastYearTransactions(subscription_id, customer_id)

    return {
        message: "Transactions list was retrieved successfully",
        data: result
    }

}

async function cancelSubscription(subscription_id) {
    const result = await ApiGateway.paddle.cancelSubscription(subscription_id,)

    return {
        message: "Subscription was canceled successfully",
        data: result
    }
}

async function cancelScheduledCancel(subscription_id) {
    const result = await ApiGateway.paddle.cancelScheduledCancel(subscription_id)

    return {
        message: "Subscription scheduled cancel was canceled successfully",
        data: result
    }
}

async function getUpdatePaymentMethodTransaction(subscription_id) {
    const result = await ApiGateway.paddle.getUpdatePaymentMethodTransaction(subscription_id)

    return {
        message: "Update payment method transaction was retrieved successfully",
        data: result
    }
}

async function publishGoogleSubscription(id_user, record) {
    const payload = { ...record }
    delete payload.acknowledge

    await taskQueue.publish(
        TasksQueue,
        process.env.TASKS_STREAM_NAME,
        {
            processingFlowType: "upsertGoogleSubscription",
            data: JSON.stringify(payload),
            id_user: String(id_user)
        }
    ).catch(err => {
        logger.error("[Redis taskQueue] Error during publishing Google Play subscription")
        throw err
    })
}

async function saveGooglePurchase(id_user, existing, purchaseToken, occurredAt, notificationType, loadedPurchase = null) {
    const purchase = loadedPurchase || await ApiGateway.googlePlay.getSubscription(purchaseToken)

    if (sandboxBlocks(purchase)) {
        return { sandboxBlocked: true }
    }

    const record = normalizeGooglePurchase(purchase, {
        occurredAt,
        notificationType,
        entityUuid: existing.entity_uuid
    })

    record.purchase_token = purchaseToken
    record.subscription_id = purchaseToken

    const owner = await customerDAO.findCustomerByPurchaseToken(purchaseToken)

    if (owner.length && owner[0].id_user !== id_user) {
        throw AppError.conflict("This purchase is linked to another account")
    }

    if (!canReplaceExistingSubscription(existing, purchaseToken, purchase.linkedPurchaseToken)) {
        throw AppError.conflict("User already has a subscription")
    }

    if (record.acknowledge) {
        try {
            await ApiGateway.googlePlay.acknowledge(record.product_id, purchaseToken)
        } catch (err) {
            err.acknowledgeFailed = true
            throw err
        }
    }

    if (!sameGoogleSnapshot(existing, record)) {
        await publishGoogleSubscription(id_user, record)
        logger.info(`Google Play subscription for user ${id_user} was added to the queue`)
    } else {
        logger.warn("Google Play subscription data is the same. No update")
    }

    return {
        sandboxBlocked: false,
        record
    }
}

async function registerGooglePurchase(id_user, purchaseToken) {
    const customerInfo = await customerDAO.getAllCustomerInfoById(id_user)

    if (!customerInfo.length) {
        throw AppError.conflict("No user with such id")
    }

    const saved = await saveGooglePurchase(
        id_user,
        customerInfo[0],
        purchaseToken,
        new Date().toISOString(),
        null
    )

    if (saved.sandboxBlocked) {
        throw AppError.bad_request("Sandbox mode only accepts Google Play test purchases")
    }

    return {
        message: "Google Play subscription recorded",
        data: {
            subscription_tier: saved.record.subscription_tier,
            subscription_status: saved.record.subscription_status,
            billing_provider: "google",
            expires_at: saved.record.expires_at,
            product_id: saved.record.product_id,
            interval: saved.record.interval
        }
    }
}

async function applyGooglePlayNotification(notification) {
    if (notification.testNotification) {
        logger.info("Google Play test notification received")
        return null
    }

    if (!notification.subscriptionNotification) {
        logger.info("Google Play notification has no subscription payload")
        return null
    }

    if (notification.packageName !== process.env.GOOGLE_PLAY_PACKAGE_NAME) {
        logger.warn("Google Play notification package name does not match")
        return null
    }

    const { purchaseToken, notificationType } = notification.subscriptionNotification
    const occurredAt = notification.eventTimeMillis
        ? new Date(Number(notification.eventTimeMillis)).toISOString()
        : new Date().toISOString()

    try {
        return await applyGooglePlayPurchase(purchaseToken, notificationType, occurredAt)
    } catch (err) {
        if (err.acknowledgeFailed) {
            logger.error(`Google Play purchase acknowledgement failed: ${err.message}`)
            throw AppError.bad_gateway("API Service Error")
        }

        if (err.statusCode === 400 || err.statusCode === 409) {
            logger.warn(err.message)
            return null
        }

        throw err
    }
}

async function applyGooglePlayPurchase(purchaseToken, notificationType, occurredAt) {
    const purchase = await ApiGateway.googlePlay.getSubscription(purchaseToken)

    if (sandboxBlocks(purchase)) {
        logger.warn("Ignored a non-test Google Play purchase because sandbox mode is on")
        return null
    }

    const externalId = purchase.externalAccountIdentifiers
        && purchase.externalAccountIdentifiers.obfuscatedExternalAccountId
    let id_user = null

    const owner = await customerDAO.findCustomerByPurchaseToken(purchaseToken)

    if (owner.length) {
        id_user = owner[0].id_user
    } else if (purchase.linkedPurchaseToken) {
        const linked = await customerDAO.findCustomerByPurchaseToken(purchase.linkedPurchaseToken)

        if (linked.length) {
            id_user = linked[0].id_user
        }
    }

    if (!id_user && externalId) {
        const found = await userDAO.findUserByUUID(externalId)

        if (found.length) {
            id_user = found[0].id_user
        }
    }

    if (!id_user) {
        logger.warn("Google Play notification could not be linked to a user")
        return null
    }

    const existingRows = await customerDAO.getAllCustomerInfoById(id_user)

    if (!existingRows.length) {
        logger.warn("Google Play notification user was not found")
        return null
    }

    const saved = await saveGooglePurchase(
        id_user,
        existingRows[0],
        purchaseToken,
        occurredAt,
        notificationType,
        purchase
    )

    if (saved.sandboxBlocked) {
        return null
    }

    return { id_user }
}

async function publishAppleSubscription(id_user, record) {
    await taskQueue.publish(
        TasksQueue,
        process.env.TASKS_STREAM_NAME,
        {
            processingFlowType: "upsertAppleSubscription",
            data: JSON.stringify(record),
            id_user: String(id_user)
        }
    ).catch(err => {
        logger.error("[Redis taskQueue] Error during publishing App Store subscription")
        throw err
    })
}

async function saveApplePurchase(id_user, existing, transactionId, occurredAt, requireAccountToken) {
    const loaded = await ApiGateway.appleStore.loadSubscription(transactionId)

    if (loaded.sandboxBlocked) {
        return { sandboxBlocked: true }
    }

    const record = normalizeAppleSubscription({
        transaction: loaded.transaction,
        renewal: loaded.renewal,
        status: loaded.status,
        entityUuid: existing.entity_uuid,
        occurredAt,
        requireAccountToken
    })

    const owner = await customerDAO.findCustomerByPurchaseToken(record.purchase_token)

    if (owner.length && owner[0].id_user !== id_user) {
        throw AppError.conflict("This purchase is linked to another account")
    }

    if (!canReplaceExistingSubscription(existing, record.purchase_token, null)) {
        throw AppError.conflict("User already has a subscription")
    }

    if (!sameAppleSnapshot(existing, record)) {
        await publishAppleSubscription(id_user, record)
        logger.info(`App Store subscription for user ${id_user} was added to the queue`)
    } else {
        logger.warn("App Store subscription data is the same. No update")
    }

    return {
        sandboxBlocked: false,
        record
    }
}

async function registerApplePurchase(id_user, transactionId) {
    const customerInfo = await customerDAO.getAllCustomerInfoById(id_user)

    if (!customerInfo.length) {
        throw AppError.conflict("No user with such id")
    }

    const saved = await saveApplePurchase(
        id_user,
        customerInfo[0],
        transactionId,
        new Date().toISOString(),
        true
    )

    if (saved.sandboxBlocked) {
        throw AppError.bad_request("Sandbox mode only accepts App Store sandbox purchases")
    }

    return {
        message: "App Store subscription recorded",
        data: {
            subscription_tier: saved.record.subscription_tier,
            subscription_status: saved.record.subscription_status,
            billing_provider: "apple",
            expires_at: saved.record.expires_at,
            product_id: saved.record.product_id,
            interval: saved.record.interval
        }
    }
}

async function applyAppleNotification(signedPayload) {
    const verified = await ApiGateway.appleStore.verifyNotification(signedPayload)

    if (verified.sandboxBlocked) {
        logger.warn("Ignored an App Store notification from the other environment")
        return null
    }

    const notification = verified.notification

    if (ApiGateway.appleStore.isTestNotification(notification)) {
        logger.info("App Store test notification received")
        return null
    }

    const signedTransactionInfo = notification.data && notification.data.signedTransactionInfo

    if (!signedTransactionInfo) {
        logger.info("App Store notification has no transaction")
        return null
    }

    const environment = notification.data.environment === "Production" ? "Production" : "Sandbox"
    let transaction

    try {
        transaction = await ApiGateway.appleStore.decodeTransaction(signedTransactionInfo, environment)
    } catch (err) {
        if (err.statusCode === 400) {
            logger.warn("App Store notification transaction could not be verified")
            return null
        }

        throw err
    }

    const transactionId = transaction.originalTransactionId || transaction.transactionId

    if (!transactionId) {
        logger.warn("App Store notification had no transaction id")
        return null
    }

    const owner = await customerDAO.findCustomerByPurchaseToken(transaction.originalTransactionId || transactionId)
    let id_user = owner.length ? owner[0].id_user : null

    const accountToken = transaction.appAccountToken
    const accountTokenIsUuid = typeof accountToken === "string"
        && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(accountToken)

    if (!id_user && accountTokenIsUuid) {
        const found = await userDAO.findUserByUUID(accountToken)

        if (found.length) {
            id_user = found[0].id_user
        }
    }

    if (!id_user) {
        logger.warn("App Store notification could not be linked to a user")
        return null
    }

    const existingRows = await customerDAO.getAllCustomerInfoById(id_user)

    if (!existingRows.length) {
        logger.warn("App Store notification user was not found")
        return null
    }

    let saved

    try {
        saved = await saveApplePurchase(
            id_user,
            existingRows[0],
            transactionId,
            notification.signedDate
                ? new Date(notification.signedDate).toISOString()
                : new Date().toISOString(),
            false
        )
    } catch (err) {
        if (err.statusCode === 400 || err.statusCode === 409) {
            logger.warn(err.message)
            return null
        }

        throw err
    }

    if (saved.sandboxBlocked) {
        return null
    }

    return { id_user }
}

function allowedPremiumPriceIds() {
    return (process.env.PADDLE_PREMIUM_PRICE_IDS || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean)
}

async function upgradePlan(subscription_id, data) {
    const priceId = data.items[0].price_id
    const allowed = allowedPremiumPriceIds()

    if (allowed.length && !allowed.includes(priceId)) {
        throw AppError.bad_request("This price is not available")
    }

    const result = await ApiGateway.paddle.upgradePlan(subscription_id, {
        proration_billing_mode: "prorated_immediately",
        items: [{
            price_id: priceId,
            quantity: 1
        }],
        on_payment_failure: "prevent_change"
    })

    return {
        message: "Subscription plan was upgraded successfully",
        data: result
    }
}

export default {
    customerUpdate: customerUpdate,
    getAllCustomerInfo: getAllCustomerInfo,
    getSubscription: getSubscription,
    getCurrentPaymentMethod: getCurrentPaymentMethod,
    getLastYearTransactions: getLastYearTransactions,
    cancelSubscription: cancelSubscription,
    cancelScheduledCancel: cancelScheduledCancel,
    getUpdatePaymentMethodTransaction: getUpdatePaymentMethodTransaction,
    upgradePlan: upgradePlan,
    registerGooglePurchase: registerGooglePurchase,
    applyGooglePlayNotification: applyGooglePlayNotification,
    registerApplePurchase: registerApplePurchase,
    applyAppleNotification: applyAppleNotification
}