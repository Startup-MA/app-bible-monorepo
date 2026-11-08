import readingHistoryDAO from "../dao/readingHistory.js"
import { logger } from "../utils/logger.js"
import { clearCacheFields } from "../utils/clearCacheFields.js"

async function syncUserReadingHistory(message) {
    const id_user = message["message"]["id_user"]

    try {
        await readingHistoryDAO.syncUserReadingHistory(
            JSON.parse(message["message"]["readingHistory"]),
            id_user
        )
    } catch(err) {
        logger.error("Error during user reading history sync transaction")
        throw err
    }

    await clearCacheFields([
        `user:${id_user}:/api/user/getUserReadingHistory`
    ])
}

export default syncUserReadingHistory