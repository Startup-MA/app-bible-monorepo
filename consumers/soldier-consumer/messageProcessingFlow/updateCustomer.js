import customerDAO from "../dao/customer.js"
import { logger } from "../utils/logger.js"
import { clearCacheFields, subscriptionCacheFields } from "../utils/clearCacheFields.js"

async function updateCustomer(message) {
    const id_user = message["message"]["id_user"]

    try {
        await customerDAO.updateCustomer(
            JSON.parse(message["message"]["data"]),
            id_user
        )
    } catch (err) {
        logger.error("Error occured during updating customer")
        throw err
    }

    await clearCacheFields(subscriptionCacheFields(id_user))
    
    logger.info("Customer updated!")
}

export default updateCustomer