import { StatusCodes } from "http-status-codes"
import redisClient from "../connections/redis.js"
import { logger } from "./logger.js"
import { issueMobileSession } from "../service/mobileSession.js"

const { Cache } = redisClient

export async function openDeviceSession(req, res, { id_user, is_admin, device, body, sendBrowser }) {
    if (device === "mobile") {
        const tokens = await issueMobileSession(id_user, is_admin)

        return res
            .status(StatusCodes.OK)
            .set("Cache-Control", "no-store")
            .json({
                ...body,
                data: {
                    ...(body.data || {}),
                    ...tokens
                }
            })
    }

    const trackerKey = `active_session:user_${id_user}`

    const rawSession = await Cache.get(trackerKey).catch(err => {
        logger.error(`[Redis Cache] Error extracting existing session from cache by trackerKey ${trackerKey}`)
        throw err
    })

    const existingSession = rawSession ? JSON.parse(rawSession) : {}

    if (existingSession.browser) {
        await Cache.del(existingSession.browser).catch(err => {
            logger.error(`[Redis Cache] Error deleting existing session: ${existingSession.browser} device: browser`)
            throw err
        })
    }

    return new Promise((resolve, reject) => {
        req.session.regenerate(async err => {
            if (err) {
                resolve(res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                    status: "success",
                    message: "Something went wrong"
                }))
                return
            }

            req.session.user = {
                id: id_user,
                device: device,
                is_admin: is_admin
            }

            const browserKey = "sess:" + req.sessionID

            await Cache.set(trackerKey, JSON.stringify({ browser: browserKey })).catch(err => {
                logger.error(`[Redis Cache] Error setting existing session: ${browserKey} device: browser`)
                logger.error("", { stack: err.stack })
            })

            req.session.save(saveErr => {
                if (saveErr) {
                    resolve(res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                        status: "success",
                        message: "Something went wrong"
                    }))
                    return
                }

                try {
                    resolve(sendBrowser())
                } catch (callbackErr) {
                    reject(callbackErr)
                }
            })
        })
    })
}
