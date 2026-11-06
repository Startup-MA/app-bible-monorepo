const STORE_EXPIRY_SLACK_MS = 24 * 60 * 60 * 1000

const STORE_GRACE_STATUSES = new Set([
    "SUBSCRIPTION_STATE_IN_GRACE_PERIOD",
    "APPLE_BILLING_GRACE_PERIOD"
])

function storeExpiryValid(customer) {
    if (customer.billing_provider !== "google" && customer.billing_provider !== "apple") return true
    if (!customer.expires_at) return true
    if (STORE_GRACE_STATUSES.has(customer.store_status)) return true

    const expiresAt = new Date(customer.expires_at).getTime()

    if (Number.isNaN(expiresAt)) return false

    return expiresAt + STORE_EXPIRY_SLACK_MS > Date.now()
}

export function hasPremiumAccess(customerInfo) {
    const customer = customerInfo && customerInfo[0]

    if (!customer) return false

    return customer.subscription_tier === "Premium"
        && (customer.subscription_status === "active" || customer.subscription_status === "trialing")
        && storeExpiryValid(customer)
}
