import { useState, useEffect } from "react"

import "../styles/Toast.css"

const VISIBLE_MS = 5000

function Toast({type, message, onHide}) {
    const [isLeaving, setIsLeaving] = useState(false)

    useEffect(() => {
        setIsLeaving(false)
        const timeoutId = setTimeout(() => setIsLeaving(true), VISIBLE_MS)

        return () => clearTimeout(timeoutId)
    }, [message])

    const handleAnimationEnd = (event) => {
        if (isLeaving && event.animationName === "toast-out") onHide()
    }

    return (
        <div
            key={message}
            className={`toast toast-${type}${isLeaving ? " is-leaving" : ""}`}
            style={{ "--toast-duration": `${VISIBLE_MS}ms` }}
            role="status"
            aria-live="polite"
            onAnimationEnd={handleAnimationEnd}
        >
            {type === "success" ? (
                <svg className="toast-icon" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                    <circle cx="10" cy="10" r="9" fill="currentColor"/>
                    <path d="M6 10.25L8.75 13L14 7.5" fill="none" stroke="#1c1c1e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
            ) : (
                <svg className="toast-icon" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                    <circle cx="10" cy="10" r="9" fill="currentColor"/>
                    <rect x="9" y="5" width="2" height="6.5" rx="1" fill="#1c1c1e"/>
                    <circle cx="10" cy="14.25" r="1.25" fill="#1c1c1e"/>
                </svg>
            )}
            <p className="toast-message">{message}</p>
            <span className="toast-progress" aria-hidden="true"></span>
        </div>
    )
}

export default Toast
