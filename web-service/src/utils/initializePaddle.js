import { initializePaddle } from "@paddle/paddle-js"

export let updater = {
    updateData: ""
}

export let paddle = null

let checkoutPurpose = ""
let checkoutOpenReported = false
const reportedTransactions = new Set()

export function markCheckout(purpose) {
    checkoutPurpose = purpose
}

function amount(value) {
    const number = Number(value)
    return Number.isFinite(number) ? number : 0
}

function checkoutMoney(checkout) {
    const total = amount(checkout?.totals?.total)
    const tax = amount(checkout?.totals?.tax)

    return {
        revenue: Math.max(0, total - tax),
        tax
    }
}

function checkoutItems(checkout) {
    if (!Array.isArray(checkout?.items)) return undefined

    return checkout.items.map(item => {
        const total = amount(item.totals?.total)
        const tax = amount(item.totals?.tax)

        return {
            item_id: item.price_id,
            item_name: item.product?.name,
            item_category: item.billing_cycle?.interval,
            item_variant: item.trial_period ? "trial" : "paid",
            price: Math.max(0, total - tax),
            quantity: item.quantity
        }
    })
}

function planFields(checkout) {
    const items = checkoutItems(checkout) || []
    const first = items[0] || {}
    const planName = items.map(item => item.item_name).filter(Boolean).join(", ")
    const fields = {}

    if (items.length) fields.items = items
    if (planName) fields.plan_name = planName
    if (first.item_category) fields.plan_interval = first.item_category
    if (first.item_variant) fields.plan_type = first.item_variant

    return fields
}

function reportCheckoutOpened(checkout) {
    if (checkoutOpenReported) return
    checkoutOpenReported = true

    const { revenue, tax } = checkoutMoney(checkout)

    window.gtag?.("event", "begin_checkout", {
        currency: checkout?.currency_code,
        value: revenue,
        tax,
        provider: "paddle",
        ...planFields(checkout)
    })
}

function reportPurchase(checkout) {
    const transactionId = checkout?.transaction_id
    const currency = checkout?.currency_code
    const { revenue, tax } = checkoutMoney(checkout)

    if (!transactionId || !currency) return
    if (reportedTransactions.has(transactionId)) return
    reportedTransactions.add(transactionId)

    window.gtag?.("event", "purchase", {
        transaction_id: transactionId,
        value: revenue,
        tax,
        currency,
        provider: "paddle",
        ...planFields(checkout)
    })
}

const paddleReady = initializePaddle({
    token: process.env.REACT_APP_PADDLE_INITIALIZE_TOKEN,
    environment: process.env.REACT_APP_PADDLE_ENVIRONMENT,
    eventCallback: (data) => {
        if (data.name === "checkout.loaded" && checkoutPurpose === "subscription") {
            reportCheckoutOpened(data.data)
        }

        if (data.name === "checkout.completed") {
            if (checkoutPurpose === "subscription") reportPurchase(data.data)
            console.log("checkout.completed")
            setTimeout(updater.updateData, 3000)
            setTimeout(updater.updateData, 5000)
        }

        if (data.name === "checkout.closed") {
            checkoutPurpose = ""
            checkoutOpenReported = false
        }
    }
}).then(instance => {
    paddle = instance || null
    return paddle
}).catch(() => {
    console.error("[Paddle] Error Loading Paddle")
    return null
})

await Promise.race([
    paddleReady,
    new Promise(resolve => setTimeout(resolve, 8000))
])

let retainCustomerId = null

export function identifyRetainCustomer(customerId) {
    const id = typeof customerId === "string" && customerId.startsWith("ctm_") ? customerId : ""

    if (id === retainCustomerId) return

    retainCustomerId = id

    const apply = () => {
        if (!window.Paddle?.Initialized || typeof window.Paddle.Update !== "function") return

        window.Paddle.Update({
            pwCustomer: id ? { id } : {}
        })
    }

    if (window.Paddle?.Initialized) apply()
    else paddleReady.then(apply)
}