import { useRef, useEffect } from "react"
import { useLocation } from "react-router-dom"
import Google from "../assets/Google.svg"

import axios from "axios"

import { getOAuthNonce } from "../utils/getOAuthNonce.js"

function GoogleButton({setError, setIsError}) {
    const location = useLocation()
    const inFlightRef = useRef(false)

    useEffect(() => {
        const resetInFlight = () => {
            inFlightRef.current = false
        }

        window.addEventListener("pageshow", resetInFlight)

        return () => window.removeEventListener("pageshow", resetInFlight)
    }, [])

    const handleGoogleLogin = () => {
        if (inFlightRef.current) return

        inFlightRef.current = true

        getOAuthNonce()
        .then(nonce => {
            const googleAuthUrl = "https://accounts.google.com/o/oauth2/v2/auth"
            const returnTo = `${location.pathname}${location.search}${location.hash}`

            const options = {
                client_id: process.env.REACT_APP_GOOGLE_CLIENT_ID,
                redirect_uri: `${process.env.REACT_APP_BACKEND_URL}/api/auth/google`,
                response_type: "code",
                scope: "openid email",
                state: JSON.stringify({
                    device: "browser",
                    returnTo: returnTo,
                    nonce: nonce
                }),
                prompt: "select_account"
            }

            const queryString = new URLSearchParams(options).toString()

            window.location.href = `${googleAuthUrl}?${queryString}`
        })
        .catch(error => {
            inFlightRef.current = false

            if (axios.isCancel?.(error) || error.name === "CanceledError") return

            setError?.(error.response?.data?.message || "Google sign in is unavailable right now. Please try again later.")
            setIsError?.(true)
        })
    }

    return (
        <>
            <button onClick={() => handleGoogleLogin()}>
                <img src={Google} />
            </button>
        </>
    )
}

export default GoogleButton