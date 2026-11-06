import { StatusCodes } from "http-status-codes"

const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"]
const APPLE_ORIGIN = "https://appleid.apple.com"

export function rejectCrossSiteRequests(req, res, next) {
    const origin = req.headers.origin

    if (SAFE_METHODS.includes(req.method) || !origin) return next()

    if (origin === process.env.FRONT_URL) return next()

    if (origin === `${req.protocol}://${req.get("host")}`) return next()

    if (origin === APPLE_ORIGIN && req.path.startsWith("/api/auth/apple")) return next()

    return res.status(StatusCodes.FORBIDDEN).json({
        status: "error",
        message: "Cross-site request is not allowed"
    })
}
