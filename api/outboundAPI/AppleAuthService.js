import BaseApiClient from "./BaseApiClient.js"
import { generateAppleClientSecret } from "../utils/generateAppleClientSecret.js"

class AppleAuthService extends BaseApiClient {
    constructor() {
        super({
            baseURL: `https://appleid.apple.com`,
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            rateLimit: {
                keyPrefix: "limit:appleAuth",
                points: 100,
                duration: 1
            }
        })
    }

    getApplePublicKey() {
        return this.request({
            method: "GET",
            url: "/auth/keys"
        })
    }

    revokeAppleRefreshToken(refresh_token, platform) {
        const { clientSecret, clientId } = generateAppleClientSecret(platform)

        return this.request({
            method: "POST",
            url: "/auth/revoke",
            data: {
                client_id: clientId,         
                client_secret: clientSecret,
                token: refresh_token,
                token_type_hint: "refresh_token"
            }
        })
    }

    appleRedirectUri(platform, device) {
        if (platform !== "web") return null

        if (device === "browser") return process.env.APPLE_REDIRECT_URI || `${process.env.BACKEND_URL}/api/auth/apple`

        return `${process.env.BACKEND_URL}/api/auth/apple/callback`
    }

    exchangeAppleCode(code, platform, device) {
        const { clientSecret, clientId } = generateAppleClientSecret(platform)
        const redirectUri = this.appleRedirectUri(platform, device)

        return this.request({
            method: "POST",
            url: "/auth/token",
            data: {
                client_id: clientId,         
                client_secret: clientSecret,
                code: code,
                grant_type: "authorization_code",
                ...(redirectUri && { redirect_uri: redirectUri })
            }
        })
    }
}

export default AppleAuthService