export function retryAfterSeconds(error, fallback) {
    const headers = error && error.headers
    const header = headers && (headers["retry-after"] || headers["Retry-After"])
    const parsed = parseInt(header, 10)

    if (Number.isFinite(parsed) && parsed > 0) return parsed

    return fallback
}
