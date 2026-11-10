import AppError from "../errors/AppError.js"

const ACTIVE_STATUSES = new Set([1, 4])

function plans() {
    const plansByProduct = new Map()
    const raw = process.env.APPLE_IAP_PLANS || ""

    for (const part of raw.split(",")) {
        const [productId, tier, interval] = part.split(":").map((value) => value.trim())

        if (!productId || !tier || !interval) continue
        if (tier !== "Premium") continue
        if (interval !== "month" && interval !== "year") continue

        plansByProduct.set(productId, { tier, interval, productId })
    }

    return plansByProduct
}

function storeStatus(status, autoRenewStatus) {
    if (status === 5) return "APPLE_REVOKED"
    if (status === 2) return "APPLE_EXPIRED"
    if (status === 3) return "APPLE_BILLING_RETRY"
    if (status === 4) return "APPLE_BILLING_GRACE_PERIOD"
    if (status === 1 && autoRenewStatus === 0) return "APPLE_AUTO_RENEW_OFF"
    if (status === 1) return "APPLE_ACTIVE"

    return "APPLE_EXPIRED"
}

function subscriptionStatus(status) {
    if (status === 3) return "past_due"
    if (ACTIVE_STATUSES.has(status)) return "active"

    return "canceled"
}

export function sandboxBlocks(environment) {
    const sandbox = process.env.APPLE_IAP_SANDBOX !== "false"

    if (sandbox) return environment !== "Sandbox"

    return environment !== "Production"
}

export function normalizeAppleSubscription({ transaction, renewal, status, entityUuid, occurredAt, requireAccountToken }) {
    const plan = plans().get(transaction.productId)

    if (!plan) {
        throw AppError.bad_request("This App Store product is not configured")
    }

    const accountToken = transaction.appAccountToken

    if (accountToken) {
        if (accountToken.toLowerCase() !== String(entityUuid).toLowerCase()) {
            throw AppError.conflict("This purchase is linked to another account")
        }
    } else if (requireAccountToken) {
        throw AppError.bad_request("Purchase is missing the account token. Set the app account token to the user uuid before buying.")
    }

    const periodEnd = transaction.expiresDate ? new Date(transaction.expiresDate).getTime() : NaN
    const graceEnd = renewal && renewal.gracePeriodExpiresDate
        ? new Date(renewal.gracePeriodExpiresDate).getTime()
        : NaN
    const ends = [periodEnd, graceEnd].filter((value) => !Number.isNaN(value))
    const expiresAt = ends.length ? new Date(Math.max(...ends)).toISOString() : null

    return {
        subscription_id: transaction.originalTransactionId,
        customer_id: `apple:${entityUuid}`,
        subscription_tier: plan.tier,
        subscription_status: subscriptionStatus(status),
        interval: plan.interval,
        occurred_at: occurredAt,
        billing_provider: "apple",
        purchase_token: transaction.originalTransactionId,
        product_id: transaction.productId,
        expires_at: expiresAt,
        store_status: storeStatus(status, renewal && renewal.autoRenewStatus)
    }
}

export function sameAppleSnapshot(existing, record) {
    if (!existing || existing.billing_provider !== "apple") return false

    const existingExpiry = existing.expires_at ? new Date(existing.expires_at).toISOString() : null
    const recordExpiry = record.expires_at ? new Date(record.expires_at).toISOString() : null

    return existing.purchase_token === record.purchase_token
        && existing.subscription_tier === record.subscription_tier
        && existing.subscription_status === record.subscription_status
        && existing.interval === record.interval
        && existing.store_status === record.store_status
        && existingExpiry === recordExpiry
}

export function appleManageUrl() {
    return "https://apps.apple.com/account/subscriptions"
}

export function toAppleShapedView(customer) {
    const scheduledCancel = customer.store_status === "APPLE_AUTO_RENEW_OFF" && customer.expires_at
        ? {
            action: "cancel",
            effective_at: customer.expires_at
        }
        : null

    const renews = customer.subscription_status === "active"
        && customer.store_status !== "APPLE_AUTO_RENEW_OFF"
        && customer.expires_at

    return {
        billing_provider: "apple",
        status: customer.subscription_status,
        items: [{
            product: { name: customer.subscription_tier }
        }],
        billing_cycle: { interval: customer.interval },
        next_billed_at: renews ? customer.expires_at : null,
        scheduled_change: scheduledCancel,
        manage_url: appleManageUrl()
    }
}
