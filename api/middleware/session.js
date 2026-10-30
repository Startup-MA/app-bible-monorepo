import session from "express-session"
import { RedisStore } from "connect-redis"
import redisClient from "../connections/redis.js"
import dotenv from "dotenv"

dotenv.config()

const { Cache } = redisClient

export default session({
    store: new RedisStore({client: Cache }),
    secret: process.env.REDIS_SESSION_SECRET,
    saveUninitialized: false,
    resave: false,
    name: "sessionId",
    cookie: {
        sameSite: process.env.NODE_ENV !== "development" ? "none" : false,
        // sameSite: "none",
        secure: process.env.NODE_ENV !== "development" ? true : false,
        // secure: true,
        httpOnly: process.env.NODE_ENV !== "development" ? true : false,
        maxAge: process.env.NODE_ENV !== "development" ? 1000 * 60 * 60 * 24 * 30 : 1000 * 60 * 120 // ms
    }
})