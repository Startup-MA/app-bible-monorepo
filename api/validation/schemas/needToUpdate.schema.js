import Joi from "joi"
import { appVersionSchema } from "./updateAppVersion.schema.js"

export const needToUpdateSchema = Joi.object({
    os: Joi.string().valid("android", "ios").required().messages({
        "any.only": "os must be one of (android, ios)",
        "any.required": "os is required"
    }),
    version: appVersionSchema.required()
})