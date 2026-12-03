function splitList(value) {
    if (!value || !value.trim()) return []

    return value.split(",").map((item) => item.trim())
}

export function reviewAccounts() {
    const emails = splitList(process.env.REVIEW_ACCOUNT_EMAILS).map((email) => email.toLowerCase())
    const passwordHashes = splitList(process.env.REVIEW_ACCOUNT_PASSWORD_HASHES)
    const codes = splitList(process.env.REVIEW_ACCOUNT_CODES)
    const premium = splitList(process.env.REVIEW_ACCOUNT_PREMIUM).map((value) => value.toLowerCase())

    if (!emails.length && !passwordHashes.length && !codes.length && !premium.length) {
        return []
    }

    if (
        emails.length !== passwordHashes.length
        || emails.length !== codes.length
        || emails.length !== premium.length
    ) {
        throw new Error("Review account settings must list the same number of emails, password hashes, codes, and premium flags")
    }

    const seenEmails = new Set()
    const seenCodes = new Set()

    return emails.map((email, index) => {
        if (!email || seenEmails.has(email)) {
            throw new Error("Review account emails must be present and unique")
        }

        seenEmails.add(email)

        const code = codes[index]

        if (!/^[1-9][0-9]{5}$/.test(code) || seenCodes.has(code)) {
            throw new Error("Review account codes must be unique numbers from 100000 to 999999")
        }

        seenCodes.add(code)

        if (!passwordHashes[index]) {
            throw new Error("Review account password hash is missing")
        }

        if (premium[index] !== "true" && premium[index] !== "false") {
            throw new Error("Review account premium flags must be true or false")
        }

        const localPart = email.split("@")[0]

        return {
            email,
            passwordHash: passwordHashes[index],
            code,
            premium: premium[index] === "true",
            billingProvider: localPart.split(".").includes("google") ? "google" : "apple"
        }
    })
}

export function isReviewAccount(email) {
    try {
        const normalized = String(email || "").trim().toLowerCase()

        return reviewAccounts().some((account) => account.email === normalized)
    } catch (error) {
        return false
    }
}

export function reviewAccountEmails() {
    try {
        return reviewAccounts().map((account) => account.email)
    } catch (error) {
        return []
    }
}
