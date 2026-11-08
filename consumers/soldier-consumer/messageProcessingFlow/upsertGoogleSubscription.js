import customerDAO from "../dao/customer.js"
import { logger } from "../utils/logger.js"
import { clearCacheFields, subscriptionCacheFields } from "../utils/clearCacheFields.js"

async function upsertGoogleSubscription(message) {
    const id_user = message["message"]["id_user"]

    try {
        await customerDAO.upsertGoogleSubscription(
            JSON.parse(message["message"]["data"]),
            id_user
        )
    } catch (err) {
        logger.error("Error occured during Google Play subscription upsert")
        throw err
    }

    await clearCacheFields(subscriptionCacheFields(id_user))

    logger.info("Google Play subscription was saved!")
}

export default upsertGoogleSubscription
