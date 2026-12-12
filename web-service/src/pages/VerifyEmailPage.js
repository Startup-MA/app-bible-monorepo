import { useState, useEffect } from "react"
import { Link, useParams } from "react-router"
import { useNavigate } from "react-router-dom"

import Header from "../components/Header.js"
import Seo from "../components/Seo.js"
import Footer from "../components/Footer.js"
import Error from "../components/Error.js"
import Loader from "../components/Loader.js"
import SignUp from "../components/SignUp.js"
import Login from "../components/Login.js"
import Reset from "../components/Reset.js"
import HiddenEmailVerification from "../components/HiddenEmailVerification.js"

import "../styles/VerifyEmailPage.css"

import axios from "axios"
import { requestErrorMessage } from "../utils/requestErrorMessage.js"

import { handleInputChange } from "../utils/handleInputChange.js"

function VerifyEmailPage() {
    const { uuid } = useParams()

    const [isAdmin, setIsAdmin] = useState(false)
    const [isUserLoggedIn, setIsUserLoggedIn] = useState(false)
    const [email, setEmail] = useState("")
    const [emailInvalid, setEmailInvalid] = useState(false)
    const [validationError, setValidationError] = useState("")
    const [allowVerification, setAllowVerification] = useState(false)

    const [error, setError] = useState({})
    const [isError, setIsError] = useState(false)
    const [isSignUp, setIsSignUp] = useState(false)
    const [isLogin, setIsLogin] = useState(false)
    const [isReset, setIsReset] = useState(false)
    const [isLoaded, setIsLoaded] = useState(false)
    
    const navigate = useNavigate()

    const validateForm = () => {
        if (!email) {
            setValidationError("Email cannot be empty.")
            setEmailInvalid(true)
            return 0
        }

        return 1
    }

    const handleEnter = (event)=> {
        if (event.keyCode === 13) {
            sendEmail()
        }
    }

    const sendEmail = () => {
        setEmailInvalid(false)
        setValidationError("") 
        if (validateForm()) {
            setIsLoaded(false)
            axios.post(`${process.env.REACT_APP_BACKEND_URL}/api/auth/hiddenEmailVerify/${uuid}`, {
                email: email
            }, {
                withCredentials: true
            })
            .then(data => {

                if (data.data.message === "Logged in successfully") {
                    window.gtag?.("event", "login", { method: "apple" })
                    return navigate("/dashboard/profile")
                }
                
                setValidationError("")
                setAllowVerification(true)
                setIsLoaded(true)
            })
            .catch(error => {
                setIsLoaded(true)
    
                if (axios.isCancel?.(error) || error.name === "CanceledError") return
    
                if (error.response) {
                    const message = requestErrorMessage(error)
                    if (message) {
                        setError(message)
                        setIsError(true)
                    }

                    if (error.response.data.errors) {
                        setValidationError(requestErrorMessage(error))

                        if (error.response.data.errors[0].email === "email") {
                            setEmailInvalid(true)
                        }
                    } else {
                        setValidationError(requestErrorMessage(error))
                    }
                } else if (error.request) {
                    setError(requestErrorMessage(error))
                    setIsError(true)
                } else {
                    if (process.env.REACT_APP_NODE_ENV === "development") {
                        setError(requestErrorMessage(error))
                        setIsError(true)
                    }
                }
            })
        }
    }

    const skipVerification = () => {
        setEmailInvalid(false)
        setValidationError("")
        setIsLoaded(false)

        axios.post(`${process.env.REACT_APP_BACKEND_URL}/api/auth/hiddenEmailSkip/${uuid}`, {}, {
            withCredentials: true
        })
        .then(data => {
            window.gtag?.("event", data.data.data?.created ? "sign_up" : "login", { method: "apple" })
            return navigate("/dashboard/profile")
        })
        .catch(error => {
            setIsLoaded(true)

            if (axios.isCancel?.(error) || error.name === "CanceledError") return

            if (error.response) {
                const message = requestErrorMessage(error)
                if (message) {
                    setError(message)
                    setIsError(true)
                }

                setValidationError(requestErrorMessage(error))
            } else if (error.request) {
                setError(requestErrorMessage(error))
                setIsError(true)
            } else {
                if (process.env.REACT_APP_NODE_ENV === "development") {
                    setError(requestErrorMessage(error))
                    setIsError(true)
                }
            }
        })
    }

    const authMe = async (controller = {}) => {
        axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/authMe`, {
                signal: controller.signal,
                withCredentials: true
            }
        ).then(data => {
            return navigate("/dashboard/profile")
        }).catch(error => {
            setIsLoaded(true)

            if (axios.isCancel?.(error) || error.name === "CanceledError") return

            if (error.response) {
                const message = requestErrorMessage(error)
                if (message) {
                    setError(message)
                    setIsError(true)
                }
            } else if (error.request) {
                setError(requestErrorMessage(error))
                setIsError(true)
            } else {
                if (process.env.REACT_APP_NODE_ENV === "development") {
                    setError(requestErrorMessage(error))
                    setIsError(true)
                }
            }
        })
    }

    const getProfile = async (controller = {}) => {
        axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/profile`, {
                signal: controller.signal,
                withCredentials: true
            }
        ).then(data => {
            return navigate("/dashboard/profile")
        }).catch(error => {
            setIsLoaded(true)

            if (axios.isCancel?.(error) || error.name === "CanceledError") return

            if (error.response) {
                const message = requestErrorMessage(error)
                if (message) {
                    setError(message)
                    setIsError(true)
                }
            } else if (error.request) {
                setError(requestErrorMessage(error))
                setIsError(true)
            } else {
                if (process.env.REACT_APP_NODE_ENV === "development") {
                    setError(requestErrorMessage(error))
                    setIsError(true)
                }
            }
        })
    }

    useEffect(() => {
        window.scrollTo(0, 0)

        const controller = new AbortController()

        authMe(controller)
        getProfile(controller)

        return () => controller.abort()
    }, [])

    return (
        <>
            <Seo title="Verify your email — The Bible" description="This page is not part of the public site." index={false} />
            <Reset isOpen={isReset} onClose={() => setIsReset(false)}/>
            <SignUp isOpen={isSignUp} setIsSignUp={setIsSignUp} setIsLogin={setIsLogin} onClose={() => setIsSignUp(false)}/>
            <Login isOpen={isLogin} setIsLogin={setIsLogin} setIsSignUp={setIsSignUp} setIsReset={setIsReset} onClose={() => setIsLogin(false)}/>
            <Header isAdmin={isAdmin} isUserLoggedIn={isUserLoggedIn} setIsSignUp={setIsSignUp} setIsLogin={setIsLogin}/>
            { isError ? (
                <Error message={error} cancelMessage={setIsError}/>
            ) : (
                <></>
            )}
            { isLoaded ? (
                <>
                    <div className="verifyEmail-content">
                        <div className="verifyEmail-form-content">
                            <h1>Email Verification</h1>
                            { allowVerification ? (
                                <HiddenEmailVerification 
                                    email={email}
                                    setAllowVerification={setAllowVerification} 
                                    setError={setError}
                                    setIsError={setIsError}
                                />
                            ) : (
                                <>
                                    { validationError ? (
                                        <p className="validation-error-message">{validationError}</p>
                                    ) : (
                                        <p className="verifyEmail-info-message">
                                            You chose to hide your email from us. Enter your email and we will send you a code to confirm it. If you already have an account with us, use its email so that Apple is linked to it.
                                        </p>
                                    ) }
                                    <div className="verifyEmail-inputs">
                                        <div className="verifyEmail-container">
                                            <input onKeyDown={handleEnter} style={emailInvalid ? {border: "1px solid #E04343"} : {}} type="email" value={email} placeholder="email" onChange={handleInputChange(setEmail)} />
                                        </div>
                                    </div>
                                    <div className="verifyEmail-controlls">
                                        <button onClick={sendEmail}>
                                            Send
                                        </button>
                                    </div>
                                    <div className="verifyEmail-skip">
                                        <p>
                                            Or keep your email hidden. Your account will use the private address Apple created for you, which ends with @privaterelay.appleid.com. Apple forwards our emails sent to that address to your real inbox. You will see this address in your profile.
                                        </p>
                                        <button onClick={skipVerification}>
                                            Keep my email hidden
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </>
            ) : (
                <Loader />
            )}
            <Footer />
        </>
    )
}

export default VerifyEmailPage