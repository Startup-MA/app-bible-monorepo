export const rateLimit = {
    keyPrefix: "limit:resend",
    points: Number(process.env.RESEND_RATE_LIMIT_PER_SEC) > 0 ? Number(process.env.RESEND_RATE_LIMIT_PER_SEC) : 2,
    duration: 1
}
