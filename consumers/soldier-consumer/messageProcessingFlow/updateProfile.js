import userDAO from "../dao/user.js"
import { logger } from "../utils/logger.js"
import { clearCacheFields } from "../utils/clearCacheFields.js"

async function updateProfile(message) {
    const id_user = message["message"]["id_user"]

    try {
        await userDAO.updateProfile(
            id_user,
            JSON.parse(message["message"]["updatedProfileData"])
        )
    } catch (err) {
        logger.error("Error occured during updating profile transaction")
        throw err
    }

    await clearCacheFields([
        `dashboard:${id_user}:/api/profile`
    ])
    
    logger.info("User profile was updated!")
}

export default updateProfile