import express from "express"
import authController from "../controllers/auth.js"
import validate from "../middleware/validation.js"
import authenticate from "../middleware/authenticate.js"
import { registerSchema, loginSchema, resetCodeSchema, verifyUserUUIDSchema, verifyUserCodeSchema, userHiddenEmailVerifySchema, userHiddenEmailVerifyCodeSchema } from "../validation/schemas/user.schema.js"
import { appleAuthSchema } from "../validation/schemas/appleAuth.schema.js"
import { googleAuthSchema } from "../validation/schemas/googleAuth.schema.js"
import { refreshTokenSchema } from "../validation/schemas/refreshToken.schema.js"
import { 
    publicRegisterRateLimiter,
    publicLoginRateLimiter,
    publicGoogleAuthRateLimiter,
    publicAppleAuthRateLimiter,
    publicHiddenEmailVerifyRateLimiter,
    publicHiddenEmailCodeVerifyRateLimiter,
    publicHiddenEmailCodeResetRateLimiter,
    publicHiddenEmailSkipRateLimiter,
    publicVerifyCodeRateLimiter,
    publicResetCodeRateLimiter,
    publicLogoutRateLimiter,
    publicRefreshRateLimiter
} from "../middleware/publicIPRateLimiter.js"
import { 
    userRegisterRateLimiter,
    userLoginRateLimiter,
    userHiddenEmailVerifyRateLimiter,
    userHiddenEmailCodeVerifyRateLimiter,
    userHiddenEmailCodeResetRateLimiter,
    userVerifyCodeRateLimiter,
    userResetCodeRateLimiter,
    userLogoutRateLimiter,
    userRefreshRateLimiter
} from "../middleware/userSpecificRateLimiter.js"

const authRouter = express.Router()

authRouter.post("/registration",
    publicRegisterRateLimiter,
    validate(registerSchema, "body"),
    userRegisterRateLimiter,
    authController.registration
)

authRouter.post("/login", 
    publicLoginRateLimiter,
    validate(loginSchema, "body"),
    userLoginRateLimiter,
    authController.login
)

authRouter.get("/google",
    publicGoogleAuthRateLimiter,
    validate(googleAuthSchema, "query"),
    authController.googleAuth
)

authRouter.post("/apple",
    publicAppleAuthRateLimiter,
    validate(appleAuthSchema, "body"),
    authController.appleAuth
)

authRouter.post("/apple/callback",
    publicAppleAuthRateLimiter,
    authController.appleCallback
)

authRouter.post("/hiddenEmailVerify/:uuid",
    publicHiddenEmailVerifyRateLimiter,
    validate(verifyUserUUIDSchema, "params"),
    validate(userHiddenEmailVerifySchema, "body"),
    userHiddenEmailVerifyRateLimiter,
    authController.hiddenEmailVerify
)

authRouter.post("/hiddenEmailCodeVerify/:uuid",
    publicHiddenEmailCodeVerifyRateLimiter,
    validate(verifyUserUUIDSchema, "params"),
    validate(userHiddenEmailVerifyCodeSchema, "body"),
    userHiddenEmailCodeVerifyRateLimiter,
    authController.hiddenEmailCodeVerify
)

authRouter.post("/hiddenEmailCodeReset/:uuid",
    publicHiddenEmailCodeResetRateLimiter,
    validate(verifyUserUUIDSchema, "params"),
    validate(userHiddenEmailVerifySchema, "body"),
    userHiddenEmailCodeResetRateLimiter,
    authController.hiddenEmailCodeReset
)

authRouter.post("/hiddenEmailSkip/:uuid",
    publicHiddenEmailSkipRateLimiter,
    validate(verifyUserUUIDSchema, "params"),
    authController.hiddenEmailSkip
)

authRouter.post("/verifyCode",
    publicVerifyCodeRateLimiter,
    validate(verifyUserCodeSchema, "body"),
    userVerifyCodeRateLimiter,
    authController.verifyCode
)

authRouter.post("/resetCode",
    publicResetCodeRateLimiter,
    validate(resetCodeSchema, "body"),
    userResetCodeRateLimiter,
    authController.resetCode
)

authRouter.post("/refresh",
    publicRefreshRateLimiter,
    validate(refreshTokenSchema, "body"),
    userRefreshRateLimiter,
    authController.refresh
)

authRouter.post("/logout",
    publicLogoutRateLimiter,
    authController.logoutByRefreshToken,
    authenticate.session,
    userLogoutRateLimiter,
    authController.logout
)

export default authRouter
