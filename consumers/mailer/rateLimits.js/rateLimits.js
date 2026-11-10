export const rateLimit = {
    keyPrefix: "limit:resend",
    points: 10,
    duration: 1
}

export const MAX_RATE_LIMIT_RETRIES = 3

const takeRateLimitSlotScript = `
local current = redis.call("INCR", KEYS[1])
local ttl = redis.call("TTL", KEYS[1])
if current == 1 or ttl == -1 then
    redis.call("EXPIRE", KEYS[1], ARGV[1])
    ttl = tonumber(ARGV[1])
end
return { current, ttl }
`

export async function reserveRateLimitSlot(cache) {
    const slot = await cache.eval(takeRateLimitSlotScript, {
        keys: [rateLimit.keyPrefix],
        arguments: [String(rateLimit.duration)]
    })

    return {
        currentRequests: Number(slot[0]),
        timeRemainingSecs: Number(slot[1])
    }
}

export async function markRateLimitFull(cache, waitSeconds) {
    await cache.setEx(rateLimit.keyPrefix, waitSeconds, String(rateLimit.points + 1))
}
