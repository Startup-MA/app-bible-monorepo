import { Resend } from "resend"
import { logger } from "../logger.js"
import { rateLimit } from "../rateLimits.js/rateLimits.js"
import redisClient from "../connections/redis.js"
import { sleep } from "../utils/sleep.js"

const { redisClientMAILER, Cache } = redisClient

const resend = new Resend(process.env.RESEND_API_KEY)

const streamName = process.env.STREAM_NAME
const groupName = process.env.GROUP_NAME

const RATE_LIMITED_ATTEMPTS = 5
const MAX_RETRY_AFTER_MS = 10000
const DEFAULT_REPLY_TO = "support@app-bible.com"

async function waitForRateLimit() {
    const { keyPrefix, points, duration } = rateLimit

    while (true) {
        try {
            const [currentRequests] = await Cache.multi()
                .incr(keyPrefix)
                .expire(keyPrefix, duration, "NX")
                .exec()

            if (Number(currentRequests) <= points) {
                return
            }

            const timeRemainingSecs = await Cache.ttl(keyPrefix)

            if (timeRemainingSecs === -1) {
                await Cache.expire(keyPrefix, duration)
            }

            const retryAfter = (timeRemainingSecs > 0 ? timeRemainingSecs : 1) * 1000

            logger.warn(`Local rate limit predictive pause: ${retryAfter / 1000} s`)

            await sleep(retryAfter)
        } catch (rejection) {
            logger.warn("Cache error:")
            logger.error("", {stack: rejection.stack})
            logger.warn("Sending email without limits verification!")
            return
        }
    }
}

async function applyRateLimitPenalty() {
    if (!Cache.isReady) {
        return
    }

    const { keyPrefix, points, duration } = rateLimit

    try {
        await Cache.setEx(keyPrefix, duration, (points + 1).toString())
    } catch (err) {
        logger.error("Failed to apply mailer penalty block")
        logger.error("", {stack: err.stack})
    }
}

function getRetryAfterMs(result, attempt) {
    const headers = result && result.headers
    const header = headers && (typeof headers.get === "function" ? headers.get("retry-after") : headers["retry-after"])
    const seconds = Number(header)
    const retryAfter = seconds > 0 ? seconds * 1000 : attempt * 1000

    return Math.min(retryAfter, MAX_RETRY_AFTER_MS)
}

async function requeue(message, idempotencyKey) {
    await redisClientMAILER.XADD(
        streamName,
        "*",
        {
            ...message["message"],
            idempotency_key: idempotencyKey
        }
    )

    await redisClientMAILER.XACKDEL(
        streamName,
        groupName,
        message["id"],
        "KEEPREF"
    )
}

export async function messageProcessing(message) {
    const start = Date.now()

    const idempotencyKey = message["message"]["idempotency_key"] || message["id"]

    const mailOptions = {
        from: process.env.RESEND_FROM_ADDRESS,
        replyTo: process.env.SUPPORT_EMAIL || DEFAULT_REPLY_TO,
        to: message["message"]["to"],
        subject: message["message"]["subject"],
        html: message["message"]["html"]
    }

    let data = null

    for (let attempt = 1; attempt <= RATE_LIMITED_ATTEMPTS; attempt++) {
        await waitForRateLimit()

        const result = await resend.emails.send(mailOptions, { idempotencyKey: idempotencyKey })

        if (!result.error) {
            data = result.data
            break
        }

        if (parseInt(result.error.statusCode, 10) !== 429) {
            throw new Error(result.error.message)
        }

        await applyRateLimitPenalty()

        if (attempt === RATE_LIMITED_ATTEMPTS) {
            logger.warn(`API rate limit persists, message requeued | id: ${message.id} | reason: ${message.message.reason}`)

            await requeue(message, idempotencyKey)

            return
        }

        const retryAfter = getRetryAfterMs(result, attempt)

        logger.warn(`API rate limit reached. Retry ${attempt}/${RATE_LIMITED_ATTEMPTS - 1} in ${retryAfter} ms`)

        await sleep(retryAfter)
    }

    await redisClientMAILER.XACKDEL(
        streamName,
        groupName,
        message["id"],
        "KEEPREF"
    )

    const end = Date.now()

    logger.info(
        `
            -------------------------------------------------------------------------------------------------------------------------------------
                Email sent | id: ${message.id} | reason: ${message.message.reason} | eid: ${data ? data.id : null} | time: ${end - start}ms
            -------------------------------------------------------------------------------------------------------------------------------------
        `
    )
}
