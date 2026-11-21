import { useEffect } from "react"
import { useLocation } from "react-router"
import axios from "axios"

import { identifyRetainCustomer } from "../utils/initializePaddle.js"

function RetainCustomer() {
    const location = useLocation()

    useEffect(() => {
        const controller = new AbortController()

        axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/profile`, {
            signal: controller.signal,
            withCredentials: true
        }).then(data => {
            identifyRetainCustomer(data.data.data?.[0]?.customer_id)
        }).catch(error => {
            if (axios.isCancel?.(error) || error.name === "CanceledError") return

            if (error.response?.status === 401 || error.response?.status === 403) {
                identifyRetainCustomer(null)
            }
        })

        return () => controller.abort()
    }, [location.pathname])

    return null
}

export default RetainCustomer
