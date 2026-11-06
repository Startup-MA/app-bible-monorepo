import livenessDAO from "../dao/liveness.js"
import redisClient from "../connections/redis.js"

const { TasksQueue, Mailer, Cache } = redisClient

async function ready() {
    const allPingsPromise = Promise.all([
        livenessDAO.health_r(),
        livenessDAO.health_rw(),
        TasksQueue.ping(),
        Mailer.ping(),
        Cache.ping()
    ])

    let timer
    const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Postgres/Redis Ping Timeout Exceeded")), 5000)
    })

    try {
        await Promise.race([allPingsPromise, timeoutPromise])
    } finally {
        clearTimeout(timer)
    }
}

export default {
    ready: ready
}
