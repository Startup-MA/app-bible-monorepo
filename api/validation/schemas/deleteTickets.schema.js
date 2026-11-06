import Joi from "joi"

const fromSchema = Joi.number()
    .positive()
    .integer()
    .max(2147483647)
    .required()
    .messages({
        "number.base": "from must be a number",
        "number.max": "from must be maximum 2147483647",
        "number.empty": "from connot be empty",
        "any.required": "from is required"
    })

const toSchema = Joi.number()
    .positive()
    .integer()
    .max(2147483647)
    .required()
    .messages({
        "number.base": "to must be a number",
        "number.max": "to must be maximum 2147483647",
        "number.empty": "to connot be empty",
        "any.required": "to is required"
    })

export const deleteTicketsSchema = Joi.object({
    from: fromSchema,
    to: toSchema
}).and("from", "to")


