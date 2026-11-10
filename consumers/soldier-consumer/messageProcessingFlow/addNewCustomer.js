import customerDAO from "../dao/customer.js"
import { logger } from "../utils/logger.js"
import { clearCacheFields, subscriptionCacheFields } from "../utils/clearCacheFields.js"

async function addNewCustomer(message) {
    const id_user = message["message"]["id_user"]

    try {
        await customerDAO.addNewCustomer(
            JSON.parse(message["message"]["data"]),
            id_user
        )
    } catch (err) {
        logger.error("Error occured during adding new customer")
        throw err
    }

    await clearCacheFields(subscriptionCacheFields(id_user))
    
    logger.info("New customer added!")
}

export default addNewCustomer