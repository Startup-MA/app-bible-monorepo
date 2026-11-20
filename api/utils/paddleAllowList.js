import { logger } from "./logger.js"
import ApiGateway from "../outboundAPI/ApiGateway.js"

const RETRY_DELAY_MS = 2000
const EMPTY_LIST_REFRESH_MS = 5000
const LOADED_LIST_REFRESH_MS = 60 * 1000

export let paddleAllowList = []

let loaded = false
let lastAttemptAt = 0
let loadInFlight = null

function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms))
}

function addressesFromCidrs(cidrs) {
    const addresses = []

    for (const cidr of cidrs) {
        const [address, prefix] = String(cidr).split("/")

        if (!address || (prefix !== undefined && prefix !== "32")) continue

        addresses.push(address)
    }

    return addresses
}

async function fetchPaddleAllowListOnce() {
    const body = await ApiGateway.paddle.getIpAddresses()
    const cidrs = body?.data?.ipv4_cidrs

    if (!Array.isArray(cidrs)) {
        throw new Error("Paddle IP list response did not include ipv4_cidrs")
    }

    const addresses = addressesFromCidrs(cidrs)

    if (addresses.length === 0) {
        throw new Error("Paddle IP list was empty")
    }

    return addresses
}

async function loadOnce() {
    lastAttemptAt = Date.now()

    try {
        paddleAllowList = await fetchPaddleAllowListOnce()
    } catch (err) {
        logger.error("Paddle webhook IP fetch failed, refetching")
        logger.error("", { stack: err.stack })

        await wait(RETRY_DELAY_MS)
        lastAttemptAt = Date.now()
        paddleAllowList = await fetchPaddleAllowListOnce()
    }

    loaded = true
    logger.info(`Loaded ${paddleAllowList.length} Paddle webhook addresses from ${process.env.PADDLE_API_URL}`)
}

export function loadPaddleAllowList() {
    if (loadInFlight) return loadInFlight

    loadInFlight = loadOnce().finally(() => {
        loadInFlight = null
    })

    return loadInFlight
}

export async function paddleIpIsAllowed(ip) {
    if (paddleAllowList.includes(ip)) return true

    const refreshAfter = loaded ? LOADED_LIST_REFRESH_MS : EMPTY_LIST_REFRESH_MS

    if (Date.now() - lastAttemptAt < refreshAfter) return false

    try {
        await loadPaddleAllowList()
    } catch (err) {
        logger.error("Paddle webhook IP refetch failed")
        logger.error("", { stack: err.stack })
    }

    return paddleAllowList.includes(ip)
}
