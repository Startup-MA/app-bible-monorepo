import { StatusCodes } from "http-status-codes"
import { paddleIpIsAllowed } from "../utils/paddleAllowList.js"

export async function allowPaddleIPWebhook(req, res, next) {
    const ip = (req.headers["x-hookdeck-original-ip"] || req.headers["cf-connecting-ip"] || req.ip || "").trim()

    if (await paddleIpIsAllowed(ip)) return next()

    return res.status(StatusCodes.FORBIDDEN).json({
        status: "error",
        message: "Request made from forbidden ip"
    })
}
