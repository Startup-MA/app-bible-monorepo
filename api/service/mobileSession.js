import mobileSessionDAO from "../dao/mobileSession.js"
import AppError from "../errors/AppError.js"
import {
    accessExpiryDate,
    hashRefreshToken,
    newRefreshToken,
    newSid,
    refreshExpiryDate,
    signAccessToken,
    verifyAccessToken
} from "../utils/mobileToken.js"

function sessionIsCurrent(row) {
    return row && new Date(row.expires_at).getTime() > Date.now()
}

export async function issueMobileSession(id_user, is_admin) {
    const sid = newSid()
    const refreshToken = newRefreshToken()
    const refreshExpiresAt = refreshExpiryDate()

    await mobileSessionDAO.replaceSession(
        id_user,
        sid,
        hashRefreshToken(refreshToken),
        refreshExpiresAt
    )

    return {
        accessToken: signAccessToken({ id_user, is_admin, sid }),
        refreshToken,
        accessTokenExpiresAt: accessExpiryDate().toISOString(),
        refreshTokenExpiresAt: refreshExpiresAt.toISOString()
    }
}

export async function refreshMobileAccess(refreshToken) {
    const row = await mobileSessionDAO.findByRefreshHash(hashRefreshToken(refreshToken))

    if (!sessionIsCurrent(row)) {
        if (row) {
            await mobileSessionDAO.deleteByUserId(row.id_user)
        }

        throw AppError.unauthorized("Access forbidden")
    }

    return {
        accessToken: signAccessToken({
            id_user: row.id_user,
            is_admin: row.is_admin,
            sid: row.sid
        }),
        accessTokenExpiresAt: accessExpiryDate().toISOString(),
        refreshTokenExpiresAt: new Date(row.expires_at).toISOString()
    }
}

const ACCESS_FORBIDDEN = "Access forbidden"
const SIGNED_IN_ON_ANOTHER_DEVICE = "Signed in on another device"

export async function userFromAccessToken(token) {
    let claims

    try {
        claims = verifyAccessToken(token)
    } catch (err) {
        if (err instanceof AppError) throw err
        return { user: null, message: ACCESS_FORBIDDEN }
    }

    if (!claims || claims.device !== "mobile" || !claims.sid || !claims.sub) {
        return { user: null, message: ACCESS_FORBIDDEN }
    }

    const row = await mobileSessionDAO.findByUserId(claims.sub)

    if (!sessionIsCurrent(row)) {
        return { user: null, message: ACCESS_FORBIDDEN }
    }

    if (row.sid !== claims.sid) {
        return { user: null, message: SIGNED_IN_ON_ANOTHER_DEVICE }
    }

    return {
        user: {
            id: row.id_user,
            device: "mobile",
            is_admin: row.is_admin === true
        },
        message: null
    }
}

export async function revokeMobileSession(id_user) {
    await mobileSessionDAO.deleteByUserId(id_user)
}

export async function revokeMobileSessionByRefreshToken(refreshToken) {
    const row = await mobileSessionDAO.findByRefreshHash(hashRefreshToken(refreshToken))

    if (row) {
        await mobileSessionDAO.deleteByUserId(row.id_user)
    }
}
