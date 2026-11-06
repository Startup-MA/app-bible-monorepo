import redisClient from "../connections/redis.js"
import { logger } from "../utils/logger.js"

const { Cache } = redisClient

const NOCACHE_TTL_SECONDS = 30

export async function clearCacheFields(fields) {
    if (!Cache.isReady) {
        logger.warn("[Redis Cache] Redis is not ready. Bypassing cache clearing.")
        return 0
    }

    if (!fields.length) {
        return 0
    }

    const transaction = Cache.multi()

    for (const field of fields) {
        transaction.setEx(`nocache:${field}`, NOCACHE_TTL_SECONDS, "1")
    }

    transaction.del(fields)

    return transaction.exec().catch((error) => {
        logger.error("", {stack: error.stack})
    })
}
