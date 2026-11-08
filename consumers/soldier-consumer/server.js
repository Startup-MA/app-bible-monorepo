import dotenv from "dotenv"
import { logger } from "./utils/logger.js"
import redisClient from "./connections/redis.js"
import http from "http"
import livenessDAO from "./dao/liveness.js"

dotenv.config()

const { Mailer, healthRedisClient } = redisClient

export const healthServer = http.createServer(async (req, res) => {
    logger.info(req.url)

    if (req.url === "/health") {
        res.writeHead(200)

        logger.info("response: /health -> OK")

        return res.end("OK")
    }

    if (req.url === "/ready") {
        let timer

        try {
            const allPingsPromise = Promise.all([
                livenessDAO.health(),
                healthRedisClient.ping(),
                Mailer.ping()
            ])

            const timeoutPromise = new Promise((_, reject) => {
                timer = setTimeout(() => reject(new Error("Ready check timeout exceeded")), 5000)
            })

            await Promise.race([allPingsPromise, timeoutPromise])

            res.writeHead(200)

            logger.info("response: /ready -> OK")

            return res.end("OK")
        } catch (error) {
            logger.error("Error during /ready check")
            logger.error({stack: error.stack})

            res.writeHead(503)

            logger.info("response: /ready -> BAD")

            return res.end("Booting")
        } finally {
            clearTimeout(timer)
        }
    }

    res.writeHead(404)
    return res.end()
})

