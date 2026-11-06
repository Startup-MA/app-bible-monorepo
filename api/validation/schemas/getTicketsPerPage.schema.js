import Joi from "joi"

const pageSchema = Joi.number()
    .positive()
    .integer()
    .max(2147483647)
    .required()
    .messages({
        "number.base": "page must be a number",
        "number.max": "page must be maximum 2147483647",
        "number.empty": "page connot be empty",
        "any.required": "page is required"
    })

export const getTicketsPerPageSchema = Joi.object({
    page: pageSchema
})