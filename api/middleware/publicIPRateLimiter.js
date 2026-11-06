import { rateLimit } from "express-rate-limit"
import { RedisStore } from "rate-limit-redis"
import redisClient from "../connections/redis.js"

const { Cache } = redisClient

// Auth

export const publicRegisterRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:register:"
    })
})

export const publicLoginRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:login:"
    })
})

export const publicGoogleAuthRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:googleAuth:"
    })
})

export const publicAppleAuthRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:appleAuth:"
    })
})

export const publicHiddenEmailVerifyRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:hiddenEmailVerify:"
    })
})

export const publicHiddenEmailCodeVerifyRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:hiddenEmailCodeVerify:"
    })
})

export const publicHiddenEmailCodeResetRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:hiddenEmailCodeReset:"
    })
})

export const publicVerifyCodeRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:verifyCode:"
    })
})

export const publicResetCodeRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:resetCode:"
    })
})

export const publicLogoutRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:logout:"
    })
})

// Webhook

export const publicPaddleWebhooksRateLimiter = rateLimit({
    windowMs: 1000,
    limit: 1000,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:paddleWebhook:"
    })
})

// liveness

export const publicHealthRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 200,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:health:"
    })
})

export const publicReadyRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 200,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:ready:"
    })
})

// Pass

export const publicForgotRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:forgot:"
    })
})

export const publicResetRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:reset:"
    })
})

// Dashboard

export const publicAuthMeRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 2000,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:authMe:"
    })
})

export const publicProfileRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 2000,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:profile:"
    })
})

// Sys

export const publicNeedToUpdateRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:needToUpdate:"
    })
})

export const publicUpdateAppVersionRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:updateAppVersion:"
    })
})

export const publicGetCurrentAppVersionRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getCurrentAppVersion:"
    })
})

export const publicGetAllBibleTextVersionsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 500,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getAllBibleTextVersions:"
    })
})

export const publicGetBibleTextVersionsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 500,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getBibleTextVersions:"
    })
})

export const publicGetAllLangsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 500,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getAllLangs:"
    })
})

export const publicCreateTicketRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:createTicket:"
    })
})

export const publicDeleteTicketsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 200,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:deleteTickets:"
    })
})

export const publicGetTicketsPerPageRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 1000,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getTicketsPerPage:"
    })
})

export const publicGetTicketsCountRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 1000,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getTicketsCount:"
    })
})

// User

export const publicSkipPersonalInfoRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:skipPersonalInfo:"
    })
})

export const publicUpdateProfileRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:updateProfile:"
    })
})

export const publicDeleteAccountRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:deleteAccount:"
    })
})

// Verses Prayers generation

export const publicCreateOrUpdateUserTopicsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 500,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:createOrUpdateUserTopics:"
    })
})

export const publicGetUserTopicsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 500,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getUserTopics:"
    })
})

export const publicGenerateDailyVersePrayerRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:generateDailyVersePrayer:"
    })
})

export const publicGetUserDailyPrayerTranslationRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getUserDailyPrayerTranslation:"
    })
})

export const publicGetUserDailyVersePrayerRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getUserDailyVersePrayer:"
    })
})

// User sync content

export const publicSyncBookmarksRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:syncBookmarks:"
    })
})

export const publicGetUserBookmarksRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 200,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getUserBookmarks:"
    })
})

export const publicSyncNotesRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:syncNotes:"
    })
})

export const publicGetUserNotesRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 200,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getUserNotes:"
    })
})

export const publicSyncUserReadingHistoryRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:syncUserReadingHistory:"
    })
})

export const publicGetUserReadingHistoryRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 200,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getUserReadingHistory:"
    })
})

export const publicSyncHighlightsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:syncHighlights:"
    })
})

export const publicGetUserHighlightsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 200,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getUserHighlights:"
    })
})

export const publicSyncPrayersRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:syncPrayers:"
    })
})

export const publicGetUserPrayersRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 200,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getUserPrayers:"
    })
})

// Customer

export const publicGetSubscriptionRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getSubscription:"
    })
})

export const publicGetCurrentPaymentMethodRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getCurrentPaymentMethod:"
    })
})

export const publicGetLastYearTransactionsRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getLastYearTransactions:"
    })
})

export const publicCancelSubscriptionRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:cancelSubscription:"
    })
})

export const publicCancelScheduledCancelRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:cancelScheduledCancel:"
    })
})

export const publicGetUpdatePaymentMethodTransactionRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:getUpdatePaymentMethodTransaction:"
    })
})

export const publicGoogleWebhooksRateLimiter = rateLimit({
    windowMs: 1000,
    limit: 1000,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:googleWebhook:"
    })
})

export const publicAppleWebhooksRateLimiter = rateLimit({
    windowMs: 1000,
    limit: 1000,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:appleWebhook:"
    })
})

export const publicApplePurchaseRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:applePurchase:"
    })
})

export const publicGooglePurchaseRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:googlePurchase:"
    })
})

export const publicUpgradePlanRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:upgradePlan:"
    })
})
export const publicOAuthStateRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    message: {
        status: "error",
        message: "Too many requests"
    },
    store: new RedisStore({
        sendCommand: (...args) => Cache.sendCommand(args),
        prefix: "rl:ip:oauthState:"
    })
})
