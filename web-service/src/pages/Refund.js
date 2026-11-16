import { useEffect, useState } from "react"
import { Link } from "react-router"

import axios from "axios"
import { requestErrorMessage } from "../utils/requestErrorMessage.js"

import Header from "../components/Header.js"
import Seo, { refundSeo } from "../components/Seo.js"
import Footer from "../components/Footer.js"
import Loader from "../components/Loader.js"
import SignUp from "../components/SignUp.js"
import Login from "../components/Login.js"
import Reset from "../components/Reset.js"
import Error from "../components/Error.js"

import "../styles/Privacy.css"

function Refund() {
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

    const getProfile = async (controller = {}) => {
        axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/profile`, {
                signal: controller.signal,
                withCredentials: true
            }
        ).then(data => {
            setIsUserLoggedIn(true)
            setIsAdmin(data.data.data[0].is_admin)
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
        getProfile(controller)

        return () => controller.abort()
    }, [])

    return (
        <>
            <Seo title={refundSeo.title} description={refundSeo.description} path={refundSeo.path} image={refundSeo.image} imageAlt={refundSeo.imageAlt} />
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
                    <h1>Refund Policy</h1>
                    <p className="updated">Last updated: November 14, 2026</p>
                    <p>How refunds work for Premium on The Bible website at <a href="https://app-bible.com">https://app-bible.com</a> and in the Bible apps for iOS and Android, and where to request one: ask Paddle within 14 days for a website purchase, Apple on iPhone, and Google Play on Android. The Service is operated by Maksim Rymasheuski, an individual developer in Poland.</p>

                    <h2>Who decides a refund</h2>
                    <p>A refund is decided by the store that billed You:</p>
                    <ul>
                        <li><p><strong>Website.</strong> Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders. Paddle provides all customer service inquiries and handles returns.</p></li>
                        <li><p><strong>iPhone.</strong> Apple bills the Apple ID and decides refunds.</p></li>
                        <li><p><strong>Android.</strong> Google Play bills the payment and decides refunds.</p></li>
                    </ul>

                    <h2>Purchases on the Website</h2>
                    <p>Refunds for purchases on the Website follow the <a href="https://www.paddle.com/legal/refund-policy">Paddle refund policy</a>. Under that policy, You can ask for a refund within 14 days of a payment, including a renewal payment. Paddle reviews each request and decides it.</p>
                    <p>If You are a consumer in the European Union or the United Kingdom, You may also have a 14-day right to withdraw from the purchase, as described in that policy.</p>
                    <p>To ask for a refund or to withdraw:</p>
                    <ul>
                        <li><p>go to <a href="https://paddle.net">https://paddle.net</a> and choose “Request refund”, or</p></li>
                        <li><p>use the link in the receipt email that Paddle sent You.</p></li>
                    </ul>
                    <p>If a refund is approved, Paddle returns the money to the original payment method where possible, and Premium on that subscription ends.</p>

                    <h2>Purchases in the apps</h2>
                    <ul>
                        <li><p><strong>iPhone.</strong> Ask Apple for a refund at <a href="https://reportaproblem.apple.com">https://reportaproblem.apple.com</a>. Apple decides the request.</p></li>
                        <li><p><strong>Android.</strong> Ask Google Play for a refund at <a href="https://support.google.com/googleplay/answer/15574897">https://support.google.com/googleplay/answer/15574897</a>. Google decides the request.</p></li>
                    </ul>

                    <h2>Free trial</h2>
                    <p>A new subscriber can start a 7-day free trial of the yearly Premium plan. You are not charged during the trial. If You cancel before the trial ends, You are not charged at all. If You do not cancel, the yearly subscription starts and the payment method is charged when the trial ends.</p>
                    <p>On the Website, cancel at least 30 minutes before the trial ends. Paddle does not accept changes to a subscription in the last 30 minutes before a charge. On iPhone, cancel at least 24 hours before the trial ends.</p>

                    <h2>Cancelling</h2>
                    <p>Cancelling a subscription stops the next renewal. It does not by itself return money You have already paid. You keep Premium until the end of the period that has been paid for.</p>
                    <ul>
                        <li><p><strong>Website.</strong> Cancel on the billing page of Your account, or at <a href="https://paddle.net">https://paddle.net</a>. Paddle does not accept a cancellation or any other change in the last 30 minutes before a renewal, so cancel earlier than that.</p></li>
                        <li><p><strong>iPhone.</strong> Cancel in the Apple ID subscription settings at least 24 hours before the end of the current period.</p></li>
                        <li><p><strong>Android.</strong> Cancel in the Google Play subscription settings.</p></li>
                    </ul>

                    <h2>Your consumer rights</h2>
                    <p>Nothing in this policy limits the rights You have under the consumer law of the country where You live, including the right to a remedy when the Service is not as described or does not work.</p>

                    <h2>Changes to This Refund Policy</h2>
                    <p>We may update this policy. The date at the top shows when it was last changed. A change does not apply to a payment made before the change.</p>

                    <h2>Contact Us</h2>
                    <p>If You need help finding Your order or have any questions about this Refund Policy, You can contact Us:</p>
                    <ul>
                        <li><p>By email: <a href="mailto:support@app-bible.com">support@app-bible.com</a></p></li>
                        <li><p>By visiting this page on Our Website: <Link to="/contact">https://app-bible.com/contact</Link></p></li>
                    </ul>
                    <p>The <Link to="/terms">Terms and Conditions</Link> also apply.</p>
                </article>
            ) : (
                <Loader />
            )}
            <Footer />
        </>
    )
}

export default Refund
