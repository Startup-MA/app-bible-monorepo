import os from "os"
import redisClient from "../connections/redis.js"
import dotenv from "dotenv"
import handleMessge from "../messageHandler/handleMessage.js"
import sleep from "../utils/sleep.js"
import { logger } from "../utils/logger.js"
import { setupRedisStreams } from "../scripts/redisSetup.js"

dotenv.config()

const { TasksQueue } = redisClient

const consumerName = process.env.POD_NAME || os.hostname()

const streamName = process.env.TASKS_STREAM_NAME
const deadMessageQueueName = process.env.DEAD_MESSAGES_QUEUE_NAME
const groupName = process.env.GROUP_NAME
const deliveriesCounterLimit = Number(process.env.DELIVERIES_COUNTER_LIMIT) || 3
const COUNT = process.env.COUNT
const BLOCK = Number(process.env.BLOCK) > 0 ? Number(process.env.BLOCK) : 5000
const CLAIM = process.env.CLAIM
const SLEEP = Number(process.env.SLEEP) || 1000

const SENSITIVE_FIELDS = ["password", "new_password", "refresh_token", "code", "uuid", "html", "id_token"]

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
    await TasksQueue.XADD(
        deadMessageQueueName,
        "*",
        {
            "content": JSON.stringify(redactMessage(message))
        }
    )

    await TasksQueue.XACKDEL(
        streamName,
        groupName,
        message["id"],
        "KEEPREF"
    )

    logger.warn(`Message was located to the dead queue | id: ${message.id} | flow type: ${message.message.processingFlowType}`)
}

async function processMessage(message) {
    if (!message["message"]) {
        await TasksQueue.XACK(streamName, groupName, message["id"])
        logger.warn(`Message without content was acknowledged | id: ${message.id}`)
        return
    }

    logger.info(
        `
            -----------------------------------------------------------------------------------------------
                Message arrived | id: ${message.id} | flow type: ${message.message.processingFlowType} | dlv_count: ${message.deliveriesCounter}
            -----------------------------------------------------------------------------------------------
        `
    )

    if (Number(message["deliveriesCounter"]) > deliveriesCounterLimit) {
        await moveToDeadQueue(message)
        return
    }

    await handleMessge(message)
}

async function reader() {
    while (!stopping) {
        let pendOrRegMess

        try {
            pendOrRegMess = await TasksQueue.XREADGROUP(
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

                await setupRedisStreams(TasksQueue)
            } else {
                logger.error("Error during reading from the tasks stream")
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
                Error during message processing | id: ${message.id} | flow type: ${message.message?.processingFlowType}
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

export default reader