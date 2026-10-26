import express from "express"
import appleWebhooksController from "../controllers/appleWebhooks.js"
import { publicAppleWebhooksRateLimiter } from "../middleware/publicIPRateLimiter.js"

const appleWebhooksRouter = express.Router()

appleWebhooksRouter.post("/",
    publicAppleWebhooksRateLimiter,
    appleWebhooksController.handler
)

export default appleWebhooksRouter
