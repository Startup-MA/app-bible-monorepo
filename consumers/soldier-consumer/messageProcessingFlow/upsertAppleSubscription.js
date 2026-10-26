import customerDAO from "../dao/customer.js"
import { logger } from "../utils/logger.js"

async function upsertAppleSubscription(message) {
    try {
        await customerDAO.upsertAppleSubscription(
            JSON.parse(message["message"]["data"]),
            message["message"]["id_user"]
        )
    } catch (err) {
        logger.error("Error occured during App Store subscription upsert")
        throw err
    }

    logger.info("App Store subscription was saved!")
}

export default upsertAppleSubscription
