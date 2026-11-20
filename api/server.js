import app from "./app.js"
import dotenv from "dotenv"
import { logger } from "./utils/logger.js"
import { gracefulShutdown } from "./utils/gracefulShutdown.js"
import { loadPaddleAllowList } from "./utils/paddleAllowList.js"

dotenv.config()

const port = process.env.APP_PORT || 3000

try {
    await loadPaddleAllowList()
} catch (err) {
    logger.error("Paddle webhook IPs are unavailable. A later webhook will refetch them")
    logger.error("", { stack: err.stack })
}

export const server = app.listen(port, () => {
    logger.info(`App is listening on port ${port}`)
})

process.on("SIGINT", () => gracefulShutdown("SIGINT"))
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"))


