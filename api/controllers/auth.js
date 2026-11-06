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
import { browserAppleReturnPath } from "../utils/browserAppleReturnPath.js"
import { readGoogleAuthState } from "../utils/readGoogleAuthState.js"
import { createOAuthNonce, consumeOAuthNonce, browserAuthFailurePath } from "../utils/oauthState.js"

const { Cache } = redisClient

async function registration(req, res, next) {
    const { email, password } = req.body 

    logger.info(`Registering new user`)

    const result = await authService.register(
        email,
        await encryptor.encrypt(password)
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
    const { code, error } = req.query
    const { device, returnTo, nonce } = readGoogleAuthState(req.query.state)

    if (!device) {
        return res.status(StatusCodes.BAD_REQUEST).json({
            status: "error",
            message: "State is invalid"
        })
    }

    logger.info(`Logging a user using Google Auth Service from device: ${device}`)

    const nonceMatches = device === "browser" && consumeOAuthNonce(req.session, nonce)

    if (error) {
        if (device === "browser") {
            return res.redirect(`${process.env.FRONT_URL}${browserAppleReturnPath(returnTo, "/")}`)
        }

        return res.status(StatusCodes.OK).json({
            status: "success",
            message: "User cancelled authorization"
        })
    }

    if (device === "browser" && !nonceMatches) {
        return res.redirect(`${process.env.FRONT_URL}${browserAuthFailurePath(returnTo, "invalid_state")}`)
    }

    const userTokens = await authService.exchangeCodeForTokens(code)

    const extractedData = authService.extractUserInfoFromGoogleToken(userTokens.data.id_token)

    const userData = await authService.verifyUserByGoogleSubOrEmail(extractedData.data.sub, extractedData.data.email)

    const trackerKey = `active_session:user_${userData.data[0]["id_user"]}`
    
    clearCacheFields([
        `dashboard:${userData.data[0]["id_user"]}:/api/authMe`
    ])

    const existingSession = JSON.parse(await Cache.get(trackerKey).catch(err => {
        logger.error(`[Redis Cache] Error extracting existing session from cache by trackerKey ${trackerKey}`)
        throw err
    })) || {mobile: "", browser: ""}

    const returnedObject = {
        status: "success",
        message: ""
    }
        
    if (device === "mobile") {
        const del = await Cache.del(existingSession[device]).catch(err => {
            logger.error(`[Redis Cache] Error deleting existing session for device: ${device}`)
            throw err
        })

        if (del) {
            returnedObject["message"] = `Session ${existingSession[device]} was closed. Only one session available on mobile!`
        }
    } else if (device === "browser") {
        const del = await Cache.del(existingSession[device]).catch(err => {
            logger.error(`[Redis Cache] Error deleting existing session for device: ${device}`)
            throw err
        })
        
        if (del) {
            returnedObject["message"] = `Session ${existingSession[device]} was closed. Only one session available in browser!`
        }
    }

    req.session.regenerate(async err => {
        if (err) {
            return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                status: "success",
                message: "Something went wrong"
            })
        }

        req.session.user = {
            id: userData.data[0]["id_user"],
            device: device,
            is_admin: userData.data[0]["is_admin"]
        }

        if (device === "mobile") {
            existingSession[device] = "sess:" + req.sessionID
            
            await Cache.set(
                trackerKey,
                JSON.stringify(existingSession)
            ).catch(err => {
                logger.error(`[Redis Cache] Error setting existing session for device: ${device}`)
                logger.error("", { stack: err.stack })
            })
        } else {
            existingSession[device] = "sess:" + req.sessionID

            await Cache.set(
                trackerKey,
                JSON.stringify(existingSession)
            ).catch(err => {
                logger.error(`[Redis Cache] Error setting existing session for device: ${device}`)
                logger.error("", { stack: err.stack })
            })
        }

        req.session.save(err => {
            if (err) {
                return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                    status: "success",
                    message: "Something went wrong"
                })
            }
            
            if (device === "browser") {
                return res.redirect(`${process.env.FRONT_URL}${browserAppleReturnPath(returnTo, "/dashboard/profile")}`)
            }
            
            return res
                .status(StatusCodes.OK)
                .header("sess", JSON.stringify(returnedObject))
                .json({
                    status: "success",
                    message: userData.message
                })
        })
    })
}

async function appleAuth(req, res, next) {
    const { code, id_token, error } = req.body
    let state = req.body.state

    if (typeof state === "string") {
        try {
            state = JSON.parse(state)
        } catch (err) {
            return res.status(StatusCodes.BAD_REQUEST).json({
                status: "error",
                message: "State is invalid JSON"
            })
        }
    }

    if (!state || typeof state !== "object" || Array.isArray(state)) {
        return res.status(StatusCodes.BAD_REQUEST).json({
            status: "error",
            message: "State is invalid JSON"
        })
    }

    const { device, platform, returnTo, nonce } = state

    if (!["mobile", "browser"].includes(device) || !["ios", "web"].includes(platform)) {
        return device === "browser" ?
            res.redirect(`${process.env.FRONT_URL}${browserAuthFailurePath(returnTo, "invalid_state")}`) :
            res.status(StatusCodes.BAD_REQUEST).json({
                status: "error",
                message: "State is invalid"
            })
    }

    logger.info(`Logging a user using Apple Auth Service from device: ${device} platform: ${platform}`)

    const nonceMatches = device === "browser" && consumeOAuthNonce(req.session, nonce)

    if (error) {
        if (error === "user_cancelled_authorize") {
            return device === "browser" ?
                res.redirect(`${process.env.FRONT_URL}${browserAppleReturnPath(returnTo, "/")}`) :
                res.status(StatusCodes.OK).json({
                    status: "success",
                    message: "User cancelled authorization"
                })
        }

        return device === "browser" ?
            res.redirect(`${process.env.FRONT_URL}${browserAuthFailurePath(returnTo, "access_denied")}`) :
            res.status(StatusCodes.BAD_REQUEST).json({
                status: "error",
                message: "Apple authorization failed"
            })
    }

    if (device === "browser" && !nonceMatches) {
        return res.redirect(`${process.env.FRONT_URL}${browserAuthFailurePath(returnTo, "invalid_state")}`)
    }

    const decodedToken = await authService.extractUserInfoFromAppleToken(
        id_token,
        platform === "web" ? process.env.APPLE_SERVICE_ID : process.env.APPLE_APP_ID
    )
    
    const userData = await authService.verifyUserByAppleSubOrEmail(decodedToken, code, platform, device)
    
    if (userData === "Apple email is unavailable") {
        return device === "browser" ? 
        res.redirect(`${process.env.FRONT_URL}/apple-email-unavailable`) : 
        res.status(StatusCodes.CONFLICT).json({
            status: "error",
            message: "Apple email is unavailable"
        })
    }

    if (!userData.data.length) {
        const pendingId = randomUUID()

        const pendingUserData = {
            appleCode: code,
            decodedToken: decodedToken,
            device: device,
            platform: platform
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

    const trackerKey = `active_session:user_${userData.data[0]["id_user"]}`
    
    const existingSession = JSON.parse(await Cache.get(trackerKey).catch(err => {
        logger.error(`[Redis Cache] Error extracting existing session from cache by trackerKey ${trackerKey}`)
        throw err
    })) || {mobile: "", browser: ""}

    const returnedObject = {
        status: "success",
        message: ""
    }
        
    if (device === "mobile") {
        const del = await Cache.del(existingSession[device]).catch(err => {
            logger.error(`[Redis Cache] Error deleting existing session for device: ${device}`)
            throw err
        })

        if (del) {
            returnedObject["message"] = `Session ${existingSession[device]} was closed. Only one session available on mobile!`
        }
    } else if (device === "browser") {
        const del = await Cache.del(existingSession[device]).catch(err => {
            logger.error(`[Redis Cache] Error deleting existing session for device: ${device}`)
            throw err
        })
        
        if (del) {
            returnedObject["message"] = `Session ${existingSession[device]} was closed. Only one session available in browser!`
        }
    }

    req.session.regenerate(async err => {
        if (err) {
            return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                status: "success",
                message: "Something went wrong"
            })
        }

        req.session.user = {
            id: userData.data[0]["id_user"],
            device: device,
            is_admin: userData.data[0]["is_admin"]
        }

        if (device === "mobile") {
            existingSession[device] = "sess:" + req.sessionID
            
            await Cache.set(
                trackerKey,
                JSON.stringify(existingSession)
            ).catch(err => {
                logger.error(`[Redis Cache] Error setting existing session for device: ${device}`)
                logger.error("", { stack: err.stack })
            })
        } else {
            existingSession[device] = "sess:" + req.sessionID

            await Cache.set(
                trackerKey,
                JSON.stringify(existingSession)
            ).catch(err => {
                logger.error(`[Redis Cache] Error setting existing session for device: ${device}`)
                logger.error("", { stack: err.stack })
            })
        }

        req.session.save(err => {
            if (err) {
                return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                    status: "success",
                    message: "Something went wrong"
                })
            }
            
            if (device === "browser") {
                return res.redirect(`${process.env.FRONT_URL}${browserAppleReturnPath(returnTo, "/dashboard/profile")}`)
            }
            
            return res
                .status(StatusCodes.OK)
                .header("sess", JSON.stringify(returnedObject))
                .json({
                    status: "success",
                    message: userData.message
                })
        })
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

    const trackerKey = `active_session:user_${userData.data[0]["id_user"]}`
    
    const existingSession = JSON.parse(await Cache.get(trackerKey).catch(err => {
        logger.error(`[Redis Cache] Error extracting existing session from cache by trackerKey ${trackerKey}`)
        throw err
    })) || {mobile: "", browser: ""}

    const returnedObject = {
        status: "success",
        message: ""
    }
        
    if (device === "mobile") {
        const del = await Cache.del(existingSession[device]).catch(err => {
            logger.error(`[Redis Cache] Error deleting existing session for device: ${device}`)
            throw err
        })

        if (del) {
            returnedObject["message"] = `Session ${existingSession[device]} was closed. Only one session available on mobile!`
        }
    } else if (device === "browser") {
        const del = await Cache.del(existingSession[device]).catch(err => {
            logger.error(`[Redis Cache] Error deleting existing session for device: ${device}`)
            throw err
        })
        
        if (del) {
            returnedObject["message"] = `Session ${existingSession[device]} was closed. Only one session available in browser!`
        }
    }

    req.session.regenerate(async err => {
        if (err) {
            return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                status: "success",
                message: "Something went wrong"
            })
        }

        req.session.user = {
            id: userData.data[0]["id_user"],
            device: device,
            is_admin: userData.data[0]["is_admin"]
        }

        if (device === "mobile") {
            existingSession[device] = "sess:" + req.sessionID
            
            await Cache.set(
                trackerKey,
                JSON.stringify(existingSession)
            ).catch(err => {
                logger.error(`[Redis Cache] Error setting existing session for device: ${device}`)
                logger.error("", { stack: err.stack })
            })
        } else {
            existingSession[device] = "sess:" + req.sessionID

            await Cache.set(
                trackerKey,
                JSON.stringify(existingSession)
            ).catch(err => {
                logger.error(`[Redis Cache] Error setting existing session for device: ${device}`)
                logger.error("", { stack: err.stack })
            })
        }

        req.session.save(err => {
            if (err) {
                return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                    status: "success",
                    message: "Something went wrong"
                })
            }

            return res
                .status(StatusCodes.OK)
                .header("sess", JSON.stringify(returnedObject))
                .json({
                    status: "success",
                    message: userData.message
                })
        })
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

    const { appleCode, decodedToken, device, platform } = pendingUserData

    logger.info(`Verifying user code for hidden email in Apple Auth Service from device: ${device} platform: ${platform}`)

    const userData = await authService.verifyUserByEmailAndCode(email, code, decodedToken, appleCode, platform, device)
    
    await Cache.del(`pending_signup:${uuid}`).catch(err => {
        logger.error(`[Redis Cache] Error deleting pending user signup data`)
        throw err
    })

    const trackerKey = `active_session:user_${userData.data[0]["id_user"]}`
    
    const existingSession = JSON.parse(await Cache.get(trackerKey).catch(err => {
        logger.error(`[Redis Cache] Error extracting existing session from cache by trackerKey ${trackerKey}`)
        throw err
    })) || {mobile: "", browser: ""}

    const returnedObject = {
        status: "success",
        message: ""
    }
        
    if (device === "mobile") {
        const del = await Cache.del(existingSession[device]).catch(err => {
            logger.error(`[Redis Cache] Error deleting existing session for device: ${device}`)
            throw err
        })

        if (del) {
            returnedObject["message"] = `Session ${existingSession[device]} was closed. Only one session available on mobile!`
        }
    } else if (device === "browser") {
        const del = await Cache.del(existingSession[device]).catch(err => {
            logger.error(`[Redis Cache] Error deleting existing session for device: ${device}`)
            throw err
        })
        
        if (del) {
            returnedObject["message"] = `Session ${existingSession[device]} was closed. Only one session available in browser!`
        }
    }

    req.session.regenerate(async err => {
        if (err) {
            return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                status: "success",
                message: "Something went wrong"
            })
        }

        req.session.user = {
            id: userData.data[0]["id_user"],
            device: device,
            is_admin: userData.data[0]["is_admin"]
        }

        if (device === "mobile") {
            existingSession[device] = "sess:" + req.sessionID
            
            await Cache.set(
                trackerKey,
                JSON.stringify(existingSession)
            ).catch(err => {
                logger.error(`[Redis Cache] Error setting existing session for device: ${device}`)
                logger.error("", { stack: err.stack })
            })
        } else {
            existingSession[device] = "sess:" + req.sessionID

            await Cache.set(
                trackerKey,
                JSON.stringify(existingSession)
            ).catch(err => {
                logger.error(`[Redis Cache] Error setting existing session for device: ${device}`)
                logger.error("", { stack: err.stack })
            })
        }

        req.session.save(err => {
            if (err) {
                return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                    status: "success",
                    message: "Something went wrong"
                })
            }
            
            return res
                .status(StatusCodes.OK)
                .header("sess", JSON.stringify(returnedObject))
                .json({
                    status: "success",
                    message: userData.message
                })
        })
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

async function logout(req, res, next) {
    const { id, device } = req.session.user

    logger.info(`Logging out a user: ${id} from device: ${device}`)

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

async function oauthState(req, res, next) {
    const nonce = createOAuthNonce()

    req.session.oauthNonce = nonce

    req.session.save(err => {
        if (err) {
            return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                status: "error",
                message: "Something went wrong"
            })
        }

        return res.status(StatusCodes.OK).json({
            status: "success",
            data: {
                nonce: nonce
            }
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
    const { device, code, email } = req.body

    logger.info(`Verifying a user code for device: ${device}`)

    const result = await authService.verifyUserByCode(code, email)
    
    const trackerKey = `active_session:user_${result.data[0]["id_user"]}`
    
    const existingSession = JSON.parse(await Cache.get(trackerKey).catch(err => {
        logger.error(`[Redis Cache] Error extracting existing session from cache by trackerKey ${trackerKey}`)
        throw err
    })) || {mobile: "", browser: ""}

    const returnedObject = {
        status: "success",
        message: ""
    }
        
    if (device === "mobile") {
        const del = await Cache.del(existingSession[device]).catch(err => {
            logger.error(`[Redis Cache] Error deleting existing session for device: ${device}`)
            throw err
        })

        if (del) {
            returnedObject["message"] = `Session ${existingSession[device]} was closed. Only one session available on mobile!`
        }
    } else if (device === "browser") {
        const del = await Cache.del(existingSession[device]).catch(err => {
            logger.error(`[Redis Cache] Error deleting existing session for device: ${device}`)
            throw err
        })
        
        if (del) {
            returnedObject["message"] = `Session ${existingSession[device]} was closed. Only one session available in browser!`
        }
    }

    req.session.regenerate(async err => {
        if (err) {
            return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                status: "success",
                message: "Something went wrong"
            })
        }

        req.session.user = {
            id: result.data[0]["id_user"],
            device: device,
            is_admin: result.data[0]["is_admin"]
        }

        if (device === "mobile") {
            existingSession[device] = "sess:" + req.sessionID
            
            await Cache.set(
                trackerKey,
                JSON.stringify(existingSession)
            ).catch(err => {
                logger.error(`[Redis Cache] Error setting existing session for device: ${device}`)
                logger.error("", { stack: err.stack })
            })
        } else {
            existingSession[device] = "sess:" + req.sessionID

            await Cache.set(
                trackerKey,
                JSON.stringify(existingSession)
            ).catch(err => {
                logger.error(`[Redis Cache] Error setting existing session for device: ${device}`)
                logger.error("", { stack: err.stack })
            })
        }

        req.session.save(err => {
            if (err) {
                return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                    status: "success",
                    message: "Something went wrong"
                })
            }

            return res
                .status(StatusCodes.OK)
                .header("sess", JSON.stringify(returnedObject))
                .json({
                    status: "success",
                    message: result.message
                })
        })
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
    hiddenEmailCodeReset: hiddenEmailCodeReset,
    logout: logout,
    oauthState: oauthState,
    resetCode: resetCode,
    verifyCode: verifyCode
}