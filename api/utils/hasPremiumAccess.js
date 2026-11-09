const STORE_EXPIRY_GRACE_MS = 60 * 60 * 1000

function storeExpiryStillCovers(customer) {
    if (customer.billing_provider !== "google" && customer.billing_provider !== "apple") {
        return true
    }

    const expiresAt = customer.expires_at ? new Date(customer.expires_at).getTime() : NaN

    if (Number.isNaN(expiresAt)) return false

    return expiresAt + STORE_EXPIRY_GRACE_MS > Date.now()
}

export function hasPremiumAccess(customerInfo) {
    const customer = customerInfo && customerInfo[0]

    if (!customer) return false

    return customer.subscription_tier === "Premium"
        && (customer.subscription_status === "active" || customer.subscription_status === "trialing")
        && storeExpiryStillCovers(customer)
}
