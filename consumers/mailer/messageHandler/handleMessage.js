import { Resend } from "resend"
import { logger } from "../logger.js"
import { rateLimit, MAX_RATE_LIMIT_RETRIES, reserveRateLimitSlot, markRateLimitFull } from "../rateLimits.js/rateLimits.js"
import redisClient from "../connections/redis.js"
import { sleep } from "../utils/sleep.js"
import { retryAfterSeconds } from "../utils/retryAfterSeconds.js"

const { redisClientMAILER, Cache } = redisClient

const resend = new Resend(process.env.RESEND_API_KEY)

const streamName = process.env.STREAM_NAME
const groupName = process.env.GROUP_NAME

export async function messageProcessing(message) {
    const { points, duration } = rateLimit

    while (true) {
        try {
            const { currentRequests, timeRemainingSecs } = await reserveRateLimitSlot(Cache)

            if (currentRequests > points) {
                const retryAfter = (timeRemainingSecs > 0 ? timeRemainingSecs : duration) * 1000

                logger.warn(`Local rate limit predictive pause: ${retryAfter / 1000} s`)

                await sleep(retryAfter)

                continue
            }

            break

        } catch (rejection) {
            logger.warn("Cache error:")
            logger.error("", {stack: rejection.stack})
            logger.warn("Sending email without limits verification!")
            break
        }
    }

    const start = Date.now()

    const mailOptions = {
        from: process.env.RESEND_FROM_ADDRESS,
        ...message["message"]
    }

    let data

    for (let attempt = 1; attempt <= MAX_RATE_LIMIT_RETRIES; attempt++) {
        const result = await resend.emails.send(mailOptions)

        if (!result.error) {
            data = result.data
            break
        }

        const statusCode = parseInt(result.error.statusCode, 10)

        if (statusCode !== 429 || attempt === MAX_RATE_LIMIT_RETRIES) {
            throw new Error(result.error.message)
        }

        const waitSeconds = retryAfterSeconds(result.error, duration)

        if (Cache.isReady) {
            try {
                await markRateLimitFull(Cache, waitSeconds)
            } catch (e) {
                logger.error("Failed to apply mailer penalty block")
                throw e
            }
        }

        logger.warn(`API rate limit reached. Retrying in ${waitSeconds} s`)
        await sleep(waitSeconds * 1000)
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