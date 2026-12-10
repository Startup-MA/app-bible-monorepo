import Joi from "joi"

export const refreshTokenSchema = Joi.object({
    refreshToken: Joi.string().trim().min(20).max(200).required().messages({
        "string.base": "refreshToken must be a string",
        "string.empty": "refreshToken cannot be empty",
        "string.min": "refreshToken is invalid",
        "string.max": "refreshToken is invalid",
        "any.required": "refreshToken is required"
    })
})
