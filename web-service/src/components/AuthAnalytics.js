import { useEffect } from "react"
import { useSearchParams } from "react-router"

const reportedAuthIds = new Set()

function AuthAnalytics() {
    const [searchParams, setSearchParams] = useSearchParams()

    useEffect(() => {
        const method = searchParams.get("auth")
        const eventName = searchParams.get("event")
        const id = searchParams.get("auth_id")
        const allowedMethod = method === "google" || method === "apple"
        const allowedEvent = eventName === "login" || eventName === "sign_up"

        if (!allowedMethod || !allowedEvent || !id) return

        const next = new URLSearchParams(searchParams)
        next.delete("auth")
        next.delete("event")
        next.delete("auth_id")
        setSearchParams(next, { replace: true })

        if (reportedAuthIds.has(id)) return
        reportedAuthIds.add(id)
        window.gtag?.("event", eventName, { method })
    }, [searchParams, setSearchParams])

    return null
}

export default AuthAnalytics
