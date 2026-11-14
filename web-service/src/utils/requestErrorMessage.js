const SESSION_CHECK = [
    "/api/profile",
    "/api/authMe",
    "/api/customer/getSubscription",
]

const HIDDEN_MESSAGES = new Set([
    "api service error",
    "something went wrong",
    "validation error",
    "access forbidden",
    "internal server error",
    "no required data",
    "custom data absence",
    "empty transactions list",
])

const statusMessage = (status) => {
    if (status === 401) return "Please sign in again."
    if (status === 403) return "You don't have access to this."
    if (status === 404) return "We couldn't find that."
    if (status === 429) return "Too many attempts. Please wait a moment and try again."
    if (status >= 500) return "Something went wrong on our side. Please try again in a moment."

    return "Something went wrong. Please try again."
}

const isSessionCheck = (url) => {
    const path = String(url || "").split("?")[0]

    return SESSION_CHECK.some(check => path.endsWith(check))
}

const readableMessage = (text) => {
    if (typeof text !== "string") return ""

    const message = text.trim()

    if (!message || message.length > 200) return ""
    if (/[\r\n]/.test(message)) return ""
    if (/node_modules|\.js:\d+|stack trace|sequelize|typeerror|referenceerror|syntaxerror|sqlstate/i.test(message)) return ""
    if (/^\[/.test(message) || /rate limit/i.test(message)) return ""
    if (HIDDEN_MESSAGES.has(message.toLowerCase().replace(/[.!]+$/, ""))) return ""

    return message
}

export const requestErrorMessage = (error) => {
    if (error.response) {
        const status = error.response.status

        if (status === 401 && isSessionCheck(error.config?.url)) return null

        const data = error.response.data || {}
        const fieldMessage = readableMessage(data.errors?.[0]?.message)
        const serverMessage = readableMessage(data.message)

        return fieldMessage || serverMessage || statusMessage(status)
    }

    if (error.request) {
        return "We couldn't reach the server. Check your connection and try again."
    }

    return "We couldn't complete that request. Please try again."
}
