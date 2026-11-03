import Joi from "joi"

export const applePurchaseSchema = Joi.object({
    transactionId: Joi.string().trim().pattern(/^[0-9]+$/).min(1).max(256).required().messages({
        "string.base": "transactionId must be a string",
        "string.empty": "transactionId cannot be empty",
        "string.pattern.base": "transactionId must contain only digits",
        "any.required": "transactionId is required"
    })
})
