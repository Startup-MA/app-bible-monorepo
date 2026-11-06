import { useRef, useEffect } from "react"
import { useLocation } from "react-router-dom"
import Apple from "../assets/Apple.svg"

import axios from "axios"

import { getOAuthNonce } from "../utils/getOAuthNonce.js"

function AppleButton({setError, setIsError}) {
    const location = useLocation()
    const inFlightRef = useRef(false)

    useEffect(() => {
        const resetInFlight = () => {
            inFlightRef.current = false
        }

        window.addEventListener("pageshow", resetInFlight)

        return () => window.removeEventListener("pageshow", resetInFlight)
    }, [])

    const handleAppleLogin = () => {
        if (inFlightRef.current) return

        inFlightRef.current = true

        getOAuthNonce()
        .then(nonce => {
            const appleAuthUrl = "https://appleid.apple.com/auth/authorize"
            const returnTo = `${location.pathname}${location.search}${location.hash}`

            const options = {
                client_id: process.env.REACT_APP_APPLE_SERVICE_ID,
                redirect_uri: `${process.env.REACT_APP_BACKEND_URL}/api/auth/apple`,
                response_type: "code id_token",
                scope: "email",
                response_mode: "form_post",
                state: JSON.stringify({
                    device: "browser",
                    platform: "web",
                    returnTo: returnTo,
                    nonce: nonce
                })
            }

            const queryString = new URLSearchParams(options).toString()

            window.location.href = `${appleAuthUrl}?${queryString}`
        })
        .catch(error => {
            inFlightRef.current = false

            if (axios.isCancel?.(error) || error.name === "CanceledError") return

            setError?.(error.response?.data?.message || "Apple sign in is unavailable right now. Please try again later.")
            setIsError?.(true)
        })
    }

    return (
        <>
            <button onClick={() => handleAppleLogin()}>
                <img src={Apple} />
            </button>
        </>
    )
}

export default AppleButton