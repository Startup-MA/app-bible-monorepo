import { initializePaddle } from "@paddle/paddle-js"

export let updater = {
    updateData: ""
}

export let paddle = null

const paddleReady = initializePaddle({
    token: process.env.REACT_APP_PADDLE_INITIALIZE_TOKEN,
    environment: process.env.REACT_APP_PADDLE_ENVIRONMENT,
    eventCallback: (data) => {
        if (data.name === "checkout.completed") {
            console.log("checkout.completed")
            setTimeout(updater.updateData, 3000)
            setTimeout(updater.updateData, 5000)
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