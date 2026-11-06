import { StatusCodes } from "http-status-codes"
import { logger } from "../utils/logger.js"

function paddleAllowList() {
    return (process.env.PADDLE_ALLOW_LIST || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean)
}

function forbidden(res) {
    return res.status(StatusCodes.FORBIDDEN).json({
        status: "error",
        message: "Request made from forbidden ip"
    })
}

export async function allowPaddleIPWebhook(req, res, next) {
    const allowList = paddleAllowList()

    if (!allowList.length) {
        logger.error("PADDLE_ALLOW_LIST is not set. Paddle webhook was rejected.")
        return forbidden(res)
    }

    const ip = String(req.ip || "").trim().replace(/^::ffff:/, "")

    if (allowList.includes(ip)) return next()

    logger.warn(`Paddle webhook was rejected from ip ${ip}`)

    return forbidden(res)
}
