import userDAO from "../dao/user.js"
import { logger } from "../utils/logger.js"
import { clearCacheFields } from "../utils/clearCacheFields.js"

async function createOrUpdateUserTopics(message) {
    const id_user = message["message"]["id_user"]

    try {
        await userDAO.createOrUpdateUserTopics(
            id_user,
            JSON.parse(message["message"]["userTopics"]) 
        )
    } catch (err) {
        logger.error("Error occured during update user topics transaction")
        throw err
    }

    await clearCacheFields([
        `user:${id_user}:/api/user/getUserTopics`
    ])
    
    logger.info("User topics are set!")
}

export default createOrUpdateUserTopics