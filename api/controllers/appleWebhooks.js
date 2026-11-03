import { StatusCodes } from "http-status-codes"
import customerService from "../service/customer.js"
import { logger } from "../utils/logger.js"
import { clearCacheFields } from "../utils/clearCacheFields.js"

async function handler(req, res, next) {
    logger.info("App Store notification hit")

    if (!req.body || !req.body.signedPayload) {
        logger.warn("App Store notification had no signed payload")

        return res.status(StatusCodes.OK).json({
            status: "success"
        })
    }

    const result = await customerService.applyAppleNotification(req.body.signedPayload)

    if (result && result.id_user) {
        clearCacheFields([
            `subscription:${result.id_user}:/api/customer/getLastYearTransactions`,
            `subscription:${result.id_user}:/api/customer/getCurrentPaymentMethod`,
            `subscription:${result.id_user}:/api/customer/getSubscription`,
            `dashboard:${result.id_user}:/api/authMe`
        ])
    }

    return res.status(StatusCodes.OK).json({
        status: "success"
    })
}

export default {
    handler: handler
}
