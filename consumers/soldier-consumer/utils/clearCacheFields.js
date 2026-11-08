import redisClient from "../connections/redis.js"

const { Cache } = redisClient

export async function clearCacheFields(fields) {
    if (!Cache.isReady) {
        throw new Error("Redis cache is not ready")
    }

    await Cache.del(fields)
}

export function subscriptionCacheFields(id_user) {
    return [
        `subscription:${id_user}:/api/customer/getLastYearTransactions`,
        `subscription:${id_user}:/api/customer/getCurrentPaymentMethod`,
        `subscription:${id_user}:/api/customer/getSubscription`,
        `dashboard:${id_user}:/api/authMe`
    ]
}
