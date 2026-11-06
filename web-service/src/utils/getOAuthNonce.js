import axios from "axios"

export const getOAuthNonce = () => {
    return axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/auth/oauthState`, {
        withCredentials: true
    }).then(data => {
        const nonce = data.data?.data?.nonce

        if (!nonce) throw new Error("OAuth state is unavailable")

        return nonce
    })
}
