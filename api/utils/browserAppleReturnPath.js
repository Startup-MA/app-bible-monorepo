import { randomBytes } from "crypto"

export function browserAppleReturnPath(returnTo, fallback) {
    if (typeof returnTo !== "string" || returnTo.length > 512) return fallback
    if (!returnTo.startsWith("/") || returnTo.startsWith("//")) return fallback
    if (returnTo.includes("\\") || returnTo.includes("://")) return fallback
    if (/[\u0000-\u001F\u007F]/.test(returnTo)) return fallback

    return returnTo
}

export function withAuthResult(returnPath, method, eventName) {
    if ((method !== "google" && method !== "apple") || (eventName !== "login" && eventName !== "sign_up")) {
        return returnPath
    }

    const hashIndex = returnPath.indexOf("#")
    const hash = hashIndex === -1 ? "" : returnPath.slice(hashIndex)
    const beforeHash = hashIndex === -1 ? returnPath : returnPath.slice(0, hashIndex)
    const queryIndex = beforeHash.indexOf("?")
    const path = queryIndex === -1 ? beforeHash : beforeHash.slice(0, queryIndex)
    const params = new URLSearchParams(queryIndex === -1 ? "" : beforeHash.slice(queryIndex + 1))

    params.set("auth", method)
    params.set("event", eventName)
    params.set("auth_id", randomBytes(8).toString("hex"))

    return `${path}?${params.toString()}${hash}`
}
