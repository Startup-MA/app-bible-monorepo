import os from "os"
import { healthServer } from "./server.js"
import { readPendings, stopReader } from "./reader/reader.js"
import { logger } from "./logger.js"
import dotenv from "dotenv"

dotenv.config()

const consumerName = process.env.POD_NAME || os.hostname()

const SHUTDOWN_TIMEOUT = Number(process.env.SHUTDOWN_TIMEOUT) || 25000

let readerLoop = null
let shuttingDown = false

async function shutdown(signal) {
    if (shuttingDown) {
        return
    }

    shuttingDown = true

    logger.warn(`${signal} received: finishing in-flight email and stopping consumer ${consumerName}`)

    setTimeout(() => {
        logger.error("Graceful shutdown timed out, exiting")
        process.exit(1)
    }, SHUTDOWN_TIMEOUT).unref()

    stopReader()

    try {
        await readerLoop
    } catch (err) {
        logger.error("", {stack: err.stack})
    }

    healthServer.close()

    process.exit(0)
}

process.on("SIGTERM", () => shutdown("SIGTERM"))
process.on("SIGINT", () => shutdown("SIGINT"))

healthServer.listen(process.env.APP_PORT, () => {
    logger.info(`K8s Health server listening on port ${process.env.APP_PORT}`);
    logger.info(`Consumer ${consumerName} is ready!`)

    readerLoop = readPendings()
})
