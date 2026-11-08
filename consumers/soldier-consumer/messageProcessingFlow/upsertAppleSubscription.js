import customerDAO from "../dao/customer.js"
import { logger } from "../utils/logger.js"
import { clearCacheFields, subscriptionCacheFields } from "../utils/clearCacheFields.js"

async function upsertAppleSubscription(message) {
    const id_user = message["message"]["id_user"]

    try {
        await customerDAO.upsertAppleSubscription(
            JSON.parse(message["message"]["data"]),
            id_user
        )
    } catch (err) {
        logger.error("Error occured during App Store subscription upsert")
        throw err
    }

    await clearCacheFields(subscriptionCacheFields(id_user))

    logger.info("App Store subscription was saved!")
}

export default upsertAppleSubscription
