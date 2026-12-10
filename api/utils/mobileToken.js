import { createHash, randomBytes, randomUUID } from "crypto"
import jwt from "jsonwebtoken"
import AppError from "../errors/AppError.js"
import { logger } from "./logger.js"

const ACCESS_TOKEN_TTL = "24h"
const ACCESS_TOKEN_MS = 24 * 60 * 60 * 1000

function secret() {
    const value = process.env.JWT_ACCESS_SECRET

    if (!value) {
        logger.error("JWT_ACCESS_SECRET is not set")
        throw AppError.bad_gateway("API Service Error")
    }

    return value
}

export function signAccessToken({ id_user, is_admin, sid }) {
    return jwt.sign(
        {
            sub: String(id_user),
            device: "mobile",
            is_admin: Boolean(is_admin),
            sid
        },
        secret(),
        {
            algorithm: "HS256",
            expiresIn: ACCESS_TOKEN_TTL,
            issuer: "bible-api",
            audience: "mobile"
        }
    )
}

export function verifyAccessToken(token) {
    return jwt.verify(token, secret(), {
        algorithms: ["HS256"],
        issuer: "bible-api",
        audience: "mobile"
    })
}

export function newRefreshToken() {
    return randomBytes(32).toString("base64url")
}

export function hashRefreshToken(token) {
    return createHash("sha256").update(token).digest("hex")
}

export function newSid() {
    return randomUUID()
}

export function refreshExpiryDate() {
    const expiresAt = new Date()
    expiresAt.setFullYear(expiresAt.getFullYear() + 1)
    return expiresAt
}

export function accessExpiryDate() {
    return new Date(Date.now() + ACCESS_TOKEN_MS)
}
