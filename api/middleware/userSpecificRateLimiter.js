import { rateLimit, ipKeyGenerator } from "express-rate-limit"
import { RedisStore } from "rate-limit-redis"
import redisClient from "../connections/redis.js"

const { Cache } = redisClient

const normalizedEmail = (req) => String(req.body.email).trim().toLowerCase()

const emailAndIpKey = (req) => `${normalizedEmail(req)}:${ipKeyGenerator(req.ip)}`

// Auth

export const userRegisterRateLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 3,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:register:"
    }),
    keyGenerator: (req, res) => req.body.email
})

const userLoginEmailAndIpRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:loginEmailIp:"
    }),
    keyGenerator: (req, res) => emailAndIpKey(req)
})

const userLoginEmailRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:loginEmail:"
    }),
    keyGenerator: (req, res) => normalizedEmail(req)
})

export const userLoginRateLimiter = [
    userLoginEmailAndIpRateLimiter,
    userLoginEmailRateLimiter
]

export const userHiddenEmailVerifyRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:hiddenEmailVerify:"
    }),
    keyGenerator: (req, res) => req.body.email
})

const userHiddenEmailCodeVerifyEmailRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:hiddenEmailCodeVerify:"
    }),
    keyGenerator: (req, res) => req.body.email
})

const userHiddenEmailCodeVerifyUuidRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:hiddenEmailCodeVerifyUuid:"
    }),
    keyGenerator: (req, res) => req.params.uuid
})

export const userHiddenEmailCodeVerifyRateLimiter = [
    userHiddenEmailCodeVerifyEmailRateLimiter,
    userHiddenEmailCodeVerifyUuidRateLimiter
]

export const userHiddenEmailCodeResetRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:hiddenEmailCodeReset:"
    }),
    keyGenerator: (req, res) => req.body.email
})

const userResetCodeEmailAndIpRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:resetCodeEmailIp:"
    }),
    keyGenerator: (req, res) => emailAndIpKey(req)
})

const userResetCodeEmailRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:resetCodeEmail:"
    }),
    keyGenerator: (req, res) => normalizedEmail(req)
})

export const userResetCodeRateLimiter = [
    userResetCodeEmailAndIpRateLimiter,
    userResetCodeEmailRateLimiter
]

const userVerifyCodeGlobalRateLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 200,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    skip: (req, res) => Boolean(req.body.email),
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:verifyCodeGlobal:"
    }),
    keyGenerator: (req, res) => "all"
})

const userVerifyCodeEmailRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req, res) => !req.body.email,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:verifyCodeEmail:"
    }),
    keyGenerator: (req, res) => normalizedEmail(req)
})

export const userVerifyCodeRateLimiter = [
    userVerifyCodeGlobalRateLimiter,
    userVerifyCodeEmailRateLimiter
]

export const userLogoutRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 3,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:logout:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

// Pass

export const userForgotRateLimiter = rateLimit({
    windowMs: 30 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:forgot:"
    }),
    keyGenerator: (req, res) => req.body.email
})

export const userResetRateLimiter = rateLimit({
    windowMs: 30 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:reset:"
    }),
    keyGenerator: (req, res) => req.params.uuid
})

// Dashboard

export const userAuthMeRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:authMe:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userProfileRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:profile:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

// Sys

export const userUpdateAppVersionRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:updateAppVersion:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGetCurrentAppVersionRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 50,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getCurrentAppVersion:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userDeleteTicketsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:deleteTickets:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGetTicketsPerPageRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 500,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getTicketsPerPage:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGetTicketsCountRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 500,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getTicketsCount:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

// User

export const userSkipPersonalInfoRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:skipPersonalInfo:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userUpdateProfileRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:updateProfile:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userDeleteAccountRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 3,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:deleteAccount:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

// Verses Prayers generation

export const userCreateOrUpdateUserTopicsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:createOrUpdateUserTopics:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGetUserTopicsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getUserTopics:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGenerateDailyVersePrayerRateLimiter = rateLimit({
    windowMs: 24 * 60 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:generateDailyVersePrayer:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGetUserDailyPrayerTranslationRateLimiter = rateLimit({
    windowMs: 24 * 60 * 60 * 1000,
    limit: 70,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getUserDailyPrayerTranslation:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGetUserDailyVersePrayerRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getUserDailyVersePrayer:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

// User sync content

export const userSyncBookmarksRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:syncBookmarks:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGetUserBookmarksRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getUserBookmarks:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userSyncNotesRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:syncNotes:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGetUserNotesRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getUserNotes:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userSyncUserReadingHistoryRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:syncUserReadingHistory:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGetUserReadingHistoryRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getUserReadingHistory:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userSyncHighlightsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:syncHighlights:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGetUserHighlightsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getUserHighlights:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userSyncPrayersRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:syncPrayers:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGetUserPrayersRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getUserPrayers:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})


// Customer

export const userGetSubscriptionRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getSubscription:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGetCurrentPaymentMethodRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getCurrentPaymentMethod:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGetLastYearTransactionsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getLastYearTransactions:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userCancelSubscriptionRateLimiter = rateLimit({
    windowMs: 30 * 60 * 1000,
    limit: 3,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:cancelSubscription:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userCancelScheduledCancelRateLimiter = rateLimit({
    windowMs: 30 * 60 * 1000,
    limit: 3,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:cancelScheduledCancel:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGetUpdatePaymentMethodTransactionRateLimiter = rateLimit({
    windowMs: 30 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:getUpdatePaymentMethodTransaction:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userApplePurchaseRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:applePurchase:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userGooglePurchaseRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:googlePurchase:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})

export const userUpgradePlanRateLimiter = rateLimit({
    windowMs: 24 * 60 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "The maximum number of attempts was reached"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:user:upgradePlan:"
    }),
    keyGenerator: (req, res) => req.session.user.id
})