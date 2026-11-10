import Joi from "joi"

const googleAuthStateSchema = Joi.object({
    device: Joi.string().valid("browser", "mobile").required().messages({
        "any.only": "device must be browser or mobile",
        "any.required": "device is required"
    }),
    returnTo: Joi.string().max(512).allow(""),
    updated_at: Joi.date().iso().messages({
        "date.format": "updated_at must be in a proper iso format"
    })
})

function parsedState(value, helpers) {
    if (value === "mobile" || value === "browser") {
        return { device: value }
    }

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

    const { error, value: validated } = googleAuthStateSchema.validate(state)

    if (error) return helpers.message(error.details[0].message)

    return validated
}

export const googleAuthSchema = Joi.object({
    code: Joi.string().trim().min(1),
    error: Joi.string().trim().min(1),
    state: Joi.any().custom(parsedState).required().messages({
        "any.required": "state is required"
    })
}).custom((value, helpers) => {
    if (!value.error && !value.code) {
        return helpers.message("code is required")
    }

    if (!value.error && !value.state.updated_at) {
        return helpers.message("updated_at is required")
    }

    return value
})
