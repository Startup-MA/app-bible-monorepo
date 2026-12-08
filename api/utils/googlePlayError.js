export const ACKNOWLEDGE_ATTEMPTS = 4

export function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms))
}

export function googleErrorDetails(data) {
    const googleError = data && data.error
    const message = (googleError && googleError.message) || ""
    const first = googleError && Array.isArray(googleError.errors) && googleError.errors[0]

    return {
        message,
        reason: (first && first.reason) || ""
    }
}

export function isConcurrentGoogleUpdate(status, details) {
    return status === 409
        && (details.reason === "concurrentUpdate" || /already in the process of being updated/i.test(details.message))
}

export function acknowledgeRetryDelay(attempt) {
    return attempt * 300
}
