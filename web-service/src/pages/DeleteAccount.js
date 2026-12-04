import { useEffect, useState } from "react"
import { Link } from "react-router"

import axios from "axios"
import { requestErrorMessage } from "../utils/requestErrorMessage.js"

import Header from "../components/Header.js"
import Seo, { deleteAccountSeo } from "../components/Seo.js"
import Footer from "../components/Footer.js"
import Loader from "../components/Loader.js"
import SignUp from "../components/SignUp.js"
import Login from "../components/Login.js"
import Reset from "../components/Reset.js"
import Error from "../components/Error.js"

import "../styles/Privacy.css"

function DeleteAccount() {
    const [isAdmin, setIsAdmin] = useState(false)
    const [isUserLoggedIn, setIsUserLoggedIn] = useState(false)
    const [error, setError] = useState({})
    const [isError, setIsError] = useState(false)
    const [isSignUp, setIsSignUp] = useState(false)
    const [isLogin, setIsLogin] = useState(false)
    const [isReset, setIsReset] = useState(false)
    const [isLoaded, setIsLoaded] = useState(false)

    const authMe = async (controller = {}) => {
        axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/authMe`, {
                signal: controller.signal,
                withCredentials: true
            }
        ).then(() => {
            setIsUserLoggedIn(true)
            setIsLoaded(true)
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

        return () => controller.abort()
    }, [])

    return (
        <>
            <Seo title={deleteAccountSeo.title} description={deleteAccountSeo.description} path={deleteAccountSeo.path} image={deleteAccountSeo.image} imageAlt={deleteAccountSeo.imageAlt} />
            <Reset isOpen={isReset} onClose={() => setIsReset(false)}/>
            <SignUp isOpen={isSignUp} setIsSignUp={setIsSignUp} setIsLogin={setIsLogin} onClose={() => setIsSignUp(false)}/>
            <Login isOpen={isLogin} setIsLogin={setIsLogin} setIsSignUp={setIsSignUp} setIsReset={setIsReset} onClose={() => setIsLogin(false)}/>
            <Header isAdmin={isAdmin} isUserLoggedIn={isUserLoggedIn} setIsSignUp={setIsSignUp} setIsLogin={setIsLogin}/>
            { isError ? (
                <Error message={error} cancelMessage={setIsError}/>
            ) : (
                <></>
            )}
            {isLoaded ? (
                <article className="legal-content">
                    <h1>Delete your Bible account</h1>
                    <p className="updated">Last updated: December 3, 2026</p>
                    <p>This page explains how to delete an account for Bible, the app, and for the website at <a href="https://app-bible.com">https://app-bible.com</a>. You do not need an account to read this page. You do need to sign in to delete the account.</p>

                    <h2>On the website</h2>
                    <ol>
                        <li>Sign in at <a href="https://app-bible.com">https://app-bible.com</a>.</li>
                        <li>Open your profile at <Link to="/dashboard/profile">https://app-bible.com/dashboard/profile</Link>.</li>
                        <li>Press Delete.</li>
                        <li>Confirm in the dialog titled Delete Account.</li>
                    </ol>

                    <h2>In the app</h2>
                    <ol>
                        <li>Open the menu.</li>
                        <li>Open Profile.</li>
                        <li>Press Delete account.</li>
                        <li>Confirm.</li>
                    </ol>

                    <h2>What happens</h2>
                    <p>The account is deleted right away and you are signed out. On the website, an active Paddle subscription is cancelled. A Google Play or App Store subscription is not cancelled by deleting the account. Cancel that subscription in Google Play or in your Apple account, or it keeps renewing.</p>

                    <h2>What is deleted</h2>
                    <p>We delete the account and the information connected with it:</p>
                    <ul>
                        <li>the account and the email address</li>
                        <li>the Google or Apple sign-in identifier</li>
                        <li>the profile, including the name, age, sex, and country you saved</li>
                        <li>notes, bookmarks, highlights, and prayers</li>
                        <li>reading history, topics, and the daily verse and prayer</li>
                        <li>the subscription status stored with the account</li>
                    </ul>

                    <h2>What is kept</h2>
                    <ul>
                        <li>Database backups: up to 30 days. A deleted account can remain in a backup until that backup is deleted. Those copies are not restored except for security, disaster recovery, or a legal duty.</li>
                        <li>Purchase and invoice records held by the store that billed you. Paddle, Apple, or Google Play keeps those records for as long as the law requires that store to keep them. We do not keep your card number, and we delete our copy of the subscription status right away.</li>
                        <li>Support tickets and contact messages: up to 24 months from the date the ticket is closed. Those messages are not connected to the account, so deleting the account does not delete them. You can ask us to delete them.</li>
                        <li>Website analytics and Firebase analytics in the app: up to 14 months.</li>
                        <li>Server logs: up to 21 days.</li>
                    </ul>
                    <p>The details are in the <Link to="/privacy">Privacy Policy</Link>. Questions can go to <a href="mailto:support@app-bible.com">support@app-bible.com</a> or the <Link to="/contact">contact page</Link>.</p>
                </article>
            ) : (
                <Loader />
            )}
            <Footer />
        </>
    )
}

export default DeleteAccount
