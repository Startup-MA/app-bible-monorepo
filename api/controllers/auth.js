import authService from "../service/auth.js"
import encryptor from "../utils/encryptor.js"
import { randomUUID } from "crypto"
import { StatusCodes } from "http-status-codes"
import redisClient from "../connections/redis.js"
import { logger } from "../utils/logger.js"
import AppError from "../errors/AppError.js"
import { clearCacheFields } from "../utils/clearCacheFields.js"
import { redirectToAndroidApple } from "../utils/redirectToAndroidApple.js"
import { rememberAppleEmail } from "../utils/rememberAppleEmail.js"
import { browserAppleReturnPath, withAuthResult } from "../utils/browserAppleReturnPath.js"
import { openDeviceSession } from "../utils/openDeviceSession.js"
import { refreshMobileAccess, revokeMobileSession, revokeMobileSessionByRefreshToken } from "../service/mobileSession.js"
import { refreshTokenSchema } from "../validation/schemas/refreshToken.schema.js"

const { Cache } = redisClient

async function registration(req, res, next) {
    const { email, password, updated_at } = req.body 

    logger.info(`Registering new user`)

    const result = await authService.register(
        email,
        await encryptor.encrypt(password),
        updated_at.toISOString()
    )

    return res.status(StatusCodes.OK).json({
        status: "success",
        message: result.message
    })     
}

async function login(req, res, next) {
    const { email, password } = req.body

    logger.info("Logging a user")

    const result = await authService.login(
        email,
        password
    )
        
    return res.status(StatusCodes.OK).json({
        status: "success",
        message: result.message,
    })
}

async function googleAuth(req, res, next) {
    const { code, error, state } = req.query
    const { device, returnTo, updated_at } = state

    logger.info(`Logging a user using Google Auth Service from device: ${device}`)

    if (error) {
        if (device === "browser") {
            return res.redirect(`${process.env.FRONT_URL}${browserAppleReturnPath(returnTo, "/")}`)
        }

        return res.status(StatusCodes.OK).json({
            status: "success",
            message: "User cancelled authorization"
        })
    }

    const userTokens = await authService.exchangeCodeForTokens(code)

    const extractedData = authService.extractUserInfoFromGoogleToken(userTokens.data.id_token)

    const userData = await authService.verifyUserByGoogleSubOrEmail(
        extractedData.data.sub,
        extractedData.data.email,
        updated_at.toISOString()
    )

    clearCacheFields([
        `dashboard:${userData.data[0]["id_user"]}:/api/authMe`
    ])

    await openDeviceSession(req, res, {
        id_user: userData.data[0]["id_user"],
        is_admin: userData.data[0]["is_admin"],
        device,
        body: {
            status: "success",
            message: userData.message
        },
        sendBrowser: () => {
            return res.redirect(`${process.env.FRONT_URL}${withAuthResult(browserAppleReturnPath(returnTo, "/dashboard/profile"), "google", userData.created ? "sign_up" : "login")}`)
        }
    })
}

async function appleAuth(req, res, next) {
    const { code, id_token, error, state } = req.body
    const { device, platform, returnTo } = state

    logger.info(`Logging a user using Apple Auth Service from device: ${device} platform: ${platform}`)

    if (error) {
        if (device === "browser") {
            return res.redirect(`${process.env.FRONT_URL}${browserAppleReturnPath(returnTo, "/")}`)
        }

        if (error === "user_cancelled_authorize") {
            return res.status(StatusCodes.OK).json({
                status: "success",
                message: "User cancelled authorization"
            })
        }

        return res.status(StatusCodes.BAD_REQUEST).json({
            status: "error",
            message: "Apple authorization failed"
        })
    }

    const decodedToken = await authService.extractUserInfoFromAppleToken(
        id_token,
        platform === "web" ? process.env.APPLE_SERVICE_ID : process.env.APPLE_APP_ID
    )

    const clientUpdatedAt = state.updated_at.toISOString()
    
    const userData = await authService.verifyUserByAppleSubOrEmail(decodedToken, code, platform, clientUpdatedAt)
    
    if (userData === "Apple email is unavailable") {
        return device === "browser" ? 
        res.redirect(`${process.env.FRONT_URL}${browserAppleReturnPath(returnTo, "/")}`) : 
        res.status(StatusCodes.CONFLICT).json({
            status: "error",
            message: "Apple email is unavailable"
        })
    }

    if (!userData.data.length) {
        const pendingId = randomUUID()

        const pendingUserData = {
            appleRefreshToken: userData.appleRefreshToken,
            decodedToken: decodedToken,
            device: device,
            platform: platform,
            updated_at: clientUpdatedAt
        }

        await Cache.setEx(`pending_signup:${pendingId}`, 900, JSON.stringify(pendingUserData)).catch(err => {
            logger.error("[Redis Cache] Error writing pending user signup data")
            throw err
        })
        
        return device === "browser" ? 
            res.redirect(`${process.env.FRONT_URL}/verifyEmail/${pendingId}`) :
            res.status(StatusCodes.OK)
                .json({
                    status: "success",
                    message: userData.message,
                    data: {
                        uuid: pendingId
                    }
                })
    }

    clearCacheFields([
        `dashboard:${userData.data[0]["id_user"]}:/api/authMe`
    ])

    await openDeviceSession(req, res, {
        id_user: userData.data[0]["id_user"],
        is_admin: userData.data[0]["is_admin"],
        device,
        body: {
            status: "success",
            message: userData.message
        },
        sendBrowser: () => {
            return res.redirect(`${process.env.FRONT_URL}${withAuthResult(browserAppleReturnPath(returnTo, "/dashboard/profile"), "apple", userData.created ? "sign_up" : "login")}`)
        }
    })
}

async function appleCallback(req, res) {
    const { code, id_token, state, error } = req.body

    logger.info("Apple Android callback")

    if (error) {
        return redirectToAndroidApple(res, {
            error: error === "user_cancelled_authorize" ? "cancelled" : "access_denied"
        })
    }

    if (!code || !id_token) {
        return redirectToAndroidApple(res, { error: "missing_token" })
    }

    const decodedToken = await authService.extractUserInfoFromAppleToken(
        id_token,
        process.env.APPLE_SERVICE_ID
    ).catch(err => {
        logger.error("Apple Android callback rejected the id_token")
        logger.error("", { stack: err.stack })
        if (err instanceof AppError) throw err
        return null
    })

    if (!decodedToken) {
        return redirectToAndroidApple(res, { error: "invalid_token" })
    }

    const email = decodedToken.data.email

    if (typeof email === "string" && email.includes("@")) {
        await rememberAppleEmail(decodedToken.data.sub, email)
    }

    return redirectToAndroidApple(res, {
        code: code,
        id_token: id_token,
        state: state
    })
}

async function hiddenEmailVerify(req, res, next) {
    const { uuid } = req.params
    const { email } = req.body

    const rawData = await Cache.get(`pending_signup:${uuid}`).catch(err => {
        logger.error("[Redis Cache] Error extracting user pending data from cache by uuid")
        throw err
    })

    if (!rawData) throw AppError.conflict("Provided UUID has expired or it's invalid.")

    const pendingUserData = JSON.parse(rawData) 
    
    const { decodedToken, device, platform } = pendingUserData
    
    logger.info(`Verifying user email hidden in Apple Auth Service from device: ${device} platform: ${platform}`)

    const userData = await authService.verifyUserByAppleSub(decodedToken, email)

    if (!userData.data.length) {
        return res.status(StatusCodes.OK)
            .json({
                status: "success",
                message: userData.message
            })
    }

    await Cache.del(`pending_signup:${uuid}`).catch(err => {
        logger.error(`[Redis Cache] Error deleting pending user signup data`)
        throw err
    })

    await openDeviceSession(req, res, {
        id_user: userData.data[0]["id_user"],
        is_admin: userData.data[0]["is_admin"],
        device,
        body: {
            status: "success",
            message: userData.message
        },
        sendBrowser: () => {
            return res
                .status(StatusCodes.OK)
                .json({
                    status: "success",
                    message: userData.message
                })
        }
    })
}

async function hiddenEmailCodeVerify(req, res, next) {
    const { uuid } = req.params
    const { email, code } = req.body
    
    const rawData = await Cache.get(`pending_signup:${uuid}`).catch(err => {
        logger.error("[Redis Cache] Error extracting user pending data from cache by uuid")
        throw err
    })

    if (!rawData) throw AppError.conflict("Provided UUID has expired or it's invalid.")
    
    const pendingUserData = JSON.parse(rawData)

    const { appleRefreshToken, decodedToken, device, platform, updated_at } = pendingUserData

    if (!appleRefreshToken) throw AppError.conflict("Provided UUID has expired or it's invalid.")

    logger.info(`Verifying user code for hidden email in Apple Auth Service from device: ${device} platform: ${platform}`)

    const userData = await authService.verifyUserByEmailAndCode(email, code, decodedToken, appleRefreshToken, platform, updated_at)
    
    await Cache.del(`pending_signup:${uuid}`).catch(err => {
        logger.error(`[Redis Cache] Error deleting pending user signup data`)
        throw err
    })

    await openDeviceSession(req, res, {
        id_user: userData.data[0]["id_user"],
        is_admin: userData.data[0]["is_admin"],
        device,
        body: {
            status: "success",
            message: userData.message,
            created: Boolean(userData.created),
            data: {
                created: Boolean(userData.created)
            }
        },
        sendBrowser: () => {
            return res
                .status(StatusCodes.OK)
                .json({
                    status: "success",
                    message: userData.message,
                    created: Boolean(userData.created),
                    data: {
                        created: Boolean(userData.created)
                    }
                })
        }
    })
}

async function hiddenEmailSkip(req, res, next) {
    const { uuid } = req.params

    const rawData = await Cache.get(`pending_signup:${uuid}`).catch(err => {
        logger.error("[Redis Cache] Error extracting user pending data from cache by uuid")
        throw err
    })

    if (!rawData) throw AppError.conflict("Provided UUID has expired or it's invalid.")

    const pendingUserData = JSON.parse(rawData)

    const { appleRefreshToken, decodedToken, device, platform, updated_at } = pendingUserData

    if (!appleRefreshToken) throw AppError.conflict("Provided UUID has expired or it's invalid.")

    logger.info(`Skipping hidden email verification in Apple Auth Service from device: ${device} platform: ${platform}`)

    const userData = await authService.skipHiddenEmailVerification(decodedToken, appleRefreshToken, platform, updated_at)

    await Cache.del(`pending_signup:${uuid}`).catch(err => {
        logger.error(`[Redis Cache] Error deleting pending user signup data`)
        throw err
    })

    clearCacheFields([
        `dashboard:${userData.data[0]["id_user"]}:/api/authMe`
    ])

    await openDeviceSession(req, res, {
        id_user: userData.data[0]["id_user"],
        is_admin: userData.data[0]["is_admin"],
        device,
        body: {
            status: "success",
            message: userData.message,
            data: {
                created: Boolean(userData.created)
            }
        },
        sendBrowser: () => {
            return res
                .status(StatusCodes.OK)
                .json({
                    status: "success",
                    message: userData.message,
                    data: {
                        created: Boolean(userData.created)
                    }
                })
        }
    })
}

async function hiddenEmailCodeReset(req, res, next) {
    const { uuid } = req.params
    const { email } = req.body

    const rawData = await Cache.get(`pending_signup:${uuid}`).catch(err => {
        logger.error("[Redis Cache] Error extracting user pending data from cache by uuid")
        throw err
    })

    if (!rawData) throw AppError.conflict("Provided UUID has expired or it's invalid.")
    
    const pendingUserData = JSON.parse(rawData)

    const { device, platform } = pendingUserData

    logger.info(`Resetting user code for hidden email in Apple Auth Service from device: ${device} platform: ${platform}`)
    
    const result = await authService.resetCodeForHiddenEmail(email)

    return res.status(StatusCodes.OK).json({
        status: "success",
        message: result.message
    })
}

async function refresh(req, res, next) {
    const tokens = await refreshMobileAccess(req.body.refreshToken)

    return res.status(StatusCodes.OK).set("Cache-Control", "no-store").json({
        status: "success",
        message: "Access token refreshed",
        data: tokens
    })
}

async function logoutByRefreshToken(req, res, next) {
    if (!req.body || req.body.refreshToken === undefined) {
        return next()
    }

    const { error, value } = refreshTokenSchema.validate(req.body, { stripUnknown: true })

    if (error) {
        return res.status(StatusCodes.BAD_REQUEST).json({
            status: "error",
            message: "Validation error",
            errors: error.details.map(detail => ({
                path: detail.path.join(),
                message: detail.message
            }))
        })
    }

    logger.info("Logging out a mobile user by refresh token")

    await revokeMobileSessionByRefreshToken(value.refreshToken)

    return res.status(StatusCodes.OK).json({
        status: "success",
        message: "User successfully logged out"
    })
}

async function logout(req, res, next) {
    const { id, device } = req.user

    logger.info(`Logging out a user: ${id} from device: ${device}`)

    if (device === "mobile") {
        await revokeMobileSession(id)
    }

    if (!req.session || !req.session.user) {
        return res.status(StatusCodes.OK).json({
            status: "success",
            message: "User successfully logged out"
        })
    }

    req.session.destroy(err => {
        if (err) {
            return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                status: "success",
                message: "Something went wrong"
            })
        }

        return res.status(StatusCodes.OK).json({
            status: "success",
            message: "User successfully logged out"
        })
    })
}

async function resetCode(req, res, next) {
    const { email, password } = req.body

    logger.info(`Resetting code for a user`)

    const result = await authService.resetCode(
        email,
        password
    )
    
    return res.status(StatusCodes.OK).json({
        status: "success",
        message: result.message
    })
}

async function verifyCode(req, res, next) {
    const { device, code, email, password } = req.body

    logger.info(`Verifying a user code for device: ${device}`)

    const result = await authService.verifyUserByCode(email, password, code)
    
    await openDeviceSession(req, res, {
        id_user: result.data[0]["id_user"],
        is_admin: result.data[0]["is_admin"],
        device,
        body: {
            status: "success",
            message: result.message
        },
        sendBrowser: () => {
            return res
                .status(StatusCodes.OK)
                .json({
                    status: "success",
                    message: result.message
                })
        }
    })
}

export default {
    registration: registration,
    login: login,
    googleAuth: googleAuth,
    appleAuth: appleAuth,
    appleCallback: appleCallback,
    hiddenEmailVerify: hiddenEmailVerify,
    hiddenEmailCodeVerify: hiddenEmailCodeVerify,
    hiddenEmailSkip: hiddenEmailSkip,
    hiddenEmailCodeReset: hiddenEmailCodeReset,
    refresh: refresh,
    logoutByRefreshToken: logoutByRefreshToken,
    logout: logout,
    resetCode: resetCode,
    verifyCode: verifyCode
}