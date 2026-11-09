import userDAO from "../dao/user.js"
import { logger } from "../utils/logger.js"
import { clearCacheFields } from "../utils/clearCacheFields.js"

async function createOrUpdateUserVersePrayer(message) {
    const id_user = message["message"]["id_user"]

    try {
        await userDAO.createOrUpdateUserVersePrayer(
            id_user,
            JSON.parse(message["message"]["userLanguage"]),
            JSON.parse(message["message"]["content"])
        )
    } catch (err) {
        logger.error("Error occured during update user verse and prayer transaction")
        throw err
    }

    await clearCacheFields([
        `user:${id_user}:/api/user/getUserDailyVersePrayer`
    ])
    
    logger.info("User verse and prayer are set!")
}

export default createOrUpdateUserVersePrayer