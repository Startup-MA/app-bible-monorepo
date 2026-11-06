import os from "os"
import dotenv from "dotenv"
import { logger } from "../logger.js"
import { setupRedisStreams } from "../scripts/redisSetup.js"
import { sleep } from "../utils/sleep.js"
import redisClient from "../connections/redis.js"
import { messageProcessing } from "../messageHandler/handleMessage.js"

dotenv.config()

const consumerName = process.env.POD_NAME || os.hostname()

const streamName = process.env.STREAM_NAME
const deadMessageQueueName = process.env.DEAD_MESSAGES_QUEUE_NAME
const groupName = process.env.GROUP_NAME
const deliveriesCounterLimit = Number(process.env.DELIVERIES_COUNTER_LIMIT) || 3
const COUNT = process.env.COUNT
const BLOCK = Number(process.env.BLOCK) > 0 ? Number(process.env.BLOCK) : 5000
const CLAIM = process.env.CLAIM
const SLEEP = Number(process.env.SLEEP) || 1000

const SENSITIVE_FIELDS = ["html", "text", "code", "password", "refresh_token"]

const { redisClientMAILER } = redisClient

let stopping = false

export function stopReader() {
    stopping = true
}

function redactMessage(message) {
    const fields = { ...message["message"] }
    const redacted = SENSITIVE_FIELDS.filter(field => field in fields)

    for (const field of redacted) {
        delete fields[field]
    }

    return {
        id: message["id"],
        deliveriesCounter: message["deliveriesCounter"],
        message: fields,
        redacted: redacted
    }
}

async function moveToDeadQueue(message) {
    await redisClientMAILER.XADD(
        deadMessageQueueName,
        "*",
        {
            "content": JSON.stringify(redactMessage(message))
        }
    )

    await redisClientMAILER.XACKDEL(
        streamName,
        groupName,
        message["id"],
        "KEEPREF"
    )

    logger.warn(`Message was located to the dead queue | id: ${message.id} | reason: ${message.message.reason}`)
}

async function processMessage(message) {
    if (!message["message"]) {
        await redisClientMAILER.XACK(streamName, groupName, message["id"])
        logger.warn(`Message without content was acknowledged | id: ${message.id}`)
        return
    }

    logger.info(
        `
            ---------------------------------------------------------------------------------
                Message arrived | id: ${message.id} | reason: ${message.message.reason} | dlv_count: ${message.deliveriesCounter}
            ---------------------------------------------------------------------------------
        `
    )

    if (Number(message["deliveriesCounter"]) > deliveriesCounterLimit) {
        await moveToDeadQueue(message)
        return
    }

    await messageProcessing(message)
}

export async function readPendings() {
    while (!stopping) {
        let pendOrRegMess

        try {
            pendOrRegMess = await redisClientMAILER.XREADGROUP(
                groupName,
                consumerName,
                {
                    key: streamName,
                    id: ">"
                }, {
                    COUNT: COUNT,
                    BLOCK: BLOCK,
                    CLAIM: CLAIM,
                }
            )
        } catch (err) {
            if (err.message.includes("NOGROUP")) {
                logger.warn("Redis amnesia detected! Rebuilding streams...")

                await setupRedisStreams(redisClientMAILER)
            } else {
                logger.error("Error during reading from the mailer stream")
                logger.error("", {stack: err.stack})

                await sleep(SLEEP)
            }

            continue
        }

        if (!pendOrRegMess) {
            logger.debug("Queue is empty")
            continue
        }

        let failed = false

        for (const message of pendOrRegMess[0]["messages"]) {
            try {
                await processMessage(message)
            } catch (err) {
                failed = true
    logger.error(
        `
            ---------------------------------------------------------------------------------------
                Error during message processing | id: ${message.id} | reason: ${message.message?.reason}
            ---------------------------------------------------------------------------------------
                Error stack: ${err.stack}
            ---------------------------------------------------------------------------------------
        `
    )
            }
        }

        if (failed && !stopping) {
            logger.warn(`Sleep for ${SLEEP} ms.....`)
            await sleep(SLEEP)
        }
    }

    logger.info("Reader stopped")
}
