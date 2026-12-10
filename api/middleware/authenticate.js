import { StatusCodes } from "http-status-codes"
import { userFromAccessToken } from "../service/mobileSession.js"

function bearerToken(req) {
    const header = req.get("authorization") || ""

    if (!header.startsWith("Bearer ")) {
        return ""
    }

    return header.slice("Bearer ".length).trim()
}

async function session(req, res, next) {
    const token = bearerToken(req)

    if (token) {
        const user = await userFromAccessToken(token)

        if (!user) {
            return res.status(StatusCodes.UNAUTHORIZED).json({
                status: "error",
                message: "Access forbidden"
            })
        }

        req.user = user
        return next()
    }

    if (!req.session.user || !req.session.user.id) {
        return res.status(StatusCodes.UNAUTHORIZED).json({
            status: "error",
            message: "Access forbidden"
        })
    }

    req.user = req.session.user
    return next()
}

async function userMobile(req, res, next) {
    if (!req.user || req.user.device !== "mobile") {
        return res.status(StatusCodes.UNAUTHORIZED).json({
            status: "error",
            message: "Only mobile session is allowed"
        })
    }

    return next()
}

async function isAdmin(req, res, next) {
    if (!req.user || !req.user.is_admin) {
        return res.status(StatusCodes.UNAUTHORIZED).json({
            status: "error",
            message: "Not an admin"
        })
    }

    return next()
}

export default {
    session: session,
    userMobile: userMobile,
    isAdmin: isAdmin
}
