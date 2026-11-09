import Joi from "joi"

const appleAuthStateSchema = Joi.object({
    device: Joi.string().valid("browser", "mobile").required().messages({
        "any.only": "device must be browser or mobile",
        "any.required": "device is required"
    }),
    platform: Joi.string().valid("web", "ios").required().messages({
        "any.only": "platform must be web or ios",
        "any.required": "platform is required"
    }),
    returnTo: Joi.string().max(512).allow(""),
    updated_at: Joi.date().iso().messages({
        "date.format": "updated_at must be in a proper iso format"
    })
}).required()

function parsedState(value, helpers) {
    let state = value

    if (typeof value === "string") {
        try {
            state = JSON.parse(value)
        } catch (err) {
            return helpers.message("State is invalid JSON")
        }
    }

    if (!state || typeof state !== "object" || Array.isArray(state)) {
        return helpers.message("State is invalid JSON")
    }

    const { error, value: validated } = appleAuthStateSchema.validate(state)

    if (error) return helpers.message(error.details[0].message)

    return validated
}

export const appleAuthSchema = Joi.object({
    code: Joi.string().trim().min(1),
    id_token: Joi.string().trim().min(1),
    error: Joi.string().trim().min(1),
    state: Joi.any().custom(parsedState).required()
}).custom((value, helpers) => {
    if (!value.error && (!value.code || !value.id_token)) {
        return helpers.message("code and id_token are required")
    }

    if (!value.error && !value.state.updated_at) {
        return helpers.message("updated_at is required")
    }

    return value
})
