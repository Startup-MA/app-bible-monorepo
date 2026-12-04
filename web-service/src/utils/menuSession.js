import axios from "axios"

let cached = null
let inflight = null

export const getMenuSession = () => cached

export const clearMenuSession = () => {
    cached = { loggedIn: false, isAdmin: false }
}

export const loadMenuSession = () => {
    if (inflight) return inflight

    inflight = axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/profile`, {
        withCredentials: true
    }).then(data => {
        cached = {
            loggedIn: true,
            isAdmin: Boolean(data.data.data[0].is_admin)
        }

        return cached
    }).catch(error => {
        if (axios.isCancel?.(error) || error.name === "CanceledError") return cached

        const status = error.response?.status

        if (status === 401 || status === 403 || !cached) {
            cached = { loggedIn: false, isAdmin: false }
        }

        return cached
    }).finally(() => {
        inflight = null
    })

    return inflight
}
