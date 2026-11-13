import { useEffect } from "react"
import { useSearchParams } from "react-router"

const reportedAuthIds = new Set()

function statisticsConsent() {
    const cookiebot = window.Cookiebot
    if (!cookiebot?.hasResponse) return null
    return cookiebot.consent?.statistics === true
}

function AuthAnalytics() {
    const [searchParams, setSearchParams] = useSearchParams()

    useEffect(() => {
        const method = searchParams.get("auth")
        const eventName = searchParams.get("event")
        const id = searchParams.get("auth_id")
        const allowedMethod = method === "google" || method === "apple"
        const allowedEvent = eventName === "login" || eventName === "sign_up"

        if (!allowedMethod || !allowedEvent || !id || reportedAuthIds.has(id)) return

        const sendEvent = () => window.gtag?.("event", eventName, { method, transport_type: "beacon" })

        const finish = (send) => {
            if (reportedAuthIds.has(id)) return
            reportedAuthIds.add(id)

            if (send && window.gtag) sendEvent()
            else if (send) window.addEventListener("gtagready", sendEvent, { once: true })

            const next = new URLSearchParams(searchParams)
            next.delete("auth")
            next.delete("event")
            next.delete("auth_id")
            setSearchParams(next, { replace: true })
        }

        const onConsent = () => {
            const allowed = statisticsConsent()
            if (allowed === null) return
            finish(allowed)
        }

        onConsent()
        window.addEventListener("CookiebotOnConsentReady", onConsent)
        window.addEventListener("CookiebotOnAccept", onConsent)
        window.addEventListener("CookiebotOnDecline", onConsent)

        return () => {
            window.removeEventListener("CookiebotOnConsentReady", onConsent)
            window.removeEventListener("CookiebotOnAccept", onConsent)
            window.removeEventListener("CookiebotOnDecline", onConsent)
        }
    }, [searchParams, setSearchParams])

    return null
}

export default AuthAnalytics
