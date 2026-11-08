import Joi from "joi"
import { compareAppVersions } from "../../utils/compareAppVersions.js"

export const appVersionSchema = Joi.string()
    .trim()
    .pattern(/^(?!0\.0\.0$)(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/)
    .required()
    .messages({
        "string.base": "App version must be a string",
        "string.empty": "App version connot be empty",
        "string.pattern.base": "App version must correspond to a proper format e.g. (1.0.0)",
        "any.required": "App version is required"
    })

const platformVersionSchema = Joi.object({
    mrv: appVersionSchema,
    mxav: appVersionSchema
}).custom((value, helpers) => {
    if (compareAppVersions(value.mrv, value.mxav) === 1) {
        return helpers.message("mrv must be less than or equal to mxav")
    }

    return value
})

export const updateAppVersionSchema = Joi.object({
    android: platformVersionSchema.required(),
    ios: platformVersionSchema.required()
})
