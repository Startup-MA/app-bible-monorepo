import express from "express"
import livenessController from "../controllers/liveness.js"
import { publicReadyRateLimiter } from "../middleware/publicIPRateLimiter.js"

const livenessRouter = express.Router()

livenessRouter.get("/health", livenessController.health)

livenessRouter.get("/ready", publicReadyRateLimiter, livenessController.ready)

export default livenessRouter
