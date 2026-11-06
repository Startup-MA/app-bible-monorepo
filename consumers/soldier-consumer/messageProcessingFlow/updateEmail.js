import userDAO from "../dao/user.js"
import { logger } from "../utils/logger.js"

async function updateEmail(message) {
    let updated

    try {
        updated = await userDAO.updateEmail(
            message["message"]["email"],
            message["message"]["id_user"]
        )
    } catch (err) {
        logger.error("Error occured during user email update transaction")
        throw err
    }
    
    if (!updated) {
        logger.warn(`User email update skipped: email is taken by another user | id_user: ${message["message"]["id_user"]}`)
        return
    }

    logger.info("User email was updated!")
}

export default updateEmail