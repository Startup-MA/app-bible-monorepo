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
        sameSite: process.env.NODE_ENV !== "development" ? "lax" : false,
        secure: process.env.NODE_ENV !== "development" ? true : false,
        // secure: true,
        httpOnly: process.env.NODE_ENV !== "development" ? true : false,
        maxAge: 1000 * 60 * 60 * 2 // ms
    }
})