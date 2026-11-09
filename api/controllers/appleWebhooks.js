import { StatusCodes } from "http-status-codes"
import customerService from "../service/customer.js"
import { logger } from "../utils/logger.js"

async function handler(req, res, next) {
    logger.info("App Store notification hit")

    if (!req.body || !req.body.signedPayload) {
        logger.warn("App Store notification had no signed payload")

        return res.status(StatusCodes.OK).json({
            status: "success"
        })
    }

    await customerService.applyAppleNotification(req.body.signedPayload)

    return res.status(StatusCodes.OK).json({
        status: "success"
    })
}

export default {
    handler: handler
}
