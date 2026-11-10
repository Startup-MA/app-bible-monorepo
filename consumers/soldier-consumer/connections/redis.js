import { createClient } from "redis"
import dotenv from "dotenv"
import { logger } from "../utils/logger.js"

dotenv.config()

const redisClientTasksQueue = await createClient({
        url: process.env.REDIS_TASKSQUEUE_URL
    })
    .on("error", err => {
        logger.error("Tasks Queue Redis Client Error")
        logger.error({stack: err.stack})
    })
    .connect()

const redisClientMailer = await createClient({
        url: process.env.REDIS_MAILER_URL,
        disableOfflineQueue: true
    })
    .on("error", err => {
        logger.error("MAILER Redis Client Error")
        logger.error({stack: err.stack})
    })
    .connect()

const redisClientCache = await createClient({
        url: process.env.REDIS_CACHE_URL
    })
    .on("error", err => {
        logger.error("CACHE Redis Client Error")
        logger.error({stack: err.stack})
    })
    .connect()

const healthRedisClient = await redisClientTasksQueue
    .duplicate()
    .on("error", err => {
        logger.error("redisClientTasksQueue Error")
        logger.error({stack: err.stack})
    }).connect()
    

export default {
    TasksQueue: redisClientTasksQueue,
    Mailer: redisClientMailer,
    Cache: redisClientCache,
    healthRedisClient: healthRedisClient
}