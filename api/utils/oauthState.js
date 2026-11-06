import { randomBytes, timingSafeEqual } from "crypto"
import { browserAppleReturnPath } from "./browserAppleReturnPath.js"

export function createOAuthNonce() {
    return randomBytes(32).toString("hex")
}

export function consumeOAuthNonce(session, nonce) {
    const expected = session ? session.oauthNonce : undefined

    if (session) delete session.oauthNonce

    if (typeof expected !== "string" || typeof nonce !== "string") return false
    const expectedBuffer = Buffer.from(expected)
    const nonceBuffer = Buffer.from(nonce)

    if (!expectedBuffer.length || expectedBuffer.length !== nonceBuffer.length) return false

    return timingSafeEqual(expectedBuffer, nonceBuffer)
}

export function browserAuthFailurePath(returnTo, error) {
    const path = browserAppleReturnPath(returnTo, "/")
    const separator = path.includes("?") ? "&" : "?"

    return `${path}${separator}error=${encodeURIComponent(error)}`
}
