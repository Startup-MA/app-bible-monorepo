import userDAO from "../dao/user.js"
import { logger } from "../utils/logger.js"
import { clearCacheFields } from "../utils/clearCacheFields.js"

async function skipPersonalInfo(message) {
    const id_user = message["message"]["id_user"]

    try {
        await userDAO.skipPersonalInfo(id_user)
    } catch (err) {
        logger.error("Error occured during skiping profile info transaction")
        throw err
    }

    await clearCacheFields([
        `dashboard:${id_user}:/api/profile`
    ])
    
    logger.info("User profile info modal skipped!")
}

export default skipPersonalInfo