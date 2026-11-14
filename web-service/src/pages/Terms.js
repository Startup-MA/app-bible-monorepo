import { useEffect, useState } from "react"
import { Link } from "react-router"

import axios from "axios"
import { requestErrorMessage } from "../utils/requestErrorMessage.js"

import Header from "../components/Header.js"
import Seo, { termsSeo } from "../components/Seo.js"
import Footer from "../components/Footer.js"
import Loader from "../components/Loader.js"
import SignUp from "../components/SignUp.js"
import Login from "../components/Login.js"
import Reset from "../components/Reset.js"
import Error from "../components/Error.js"

import "../styles/Privacy.css"

function Terms() {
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
            <Seo title={termsSeo.title} description={termsSeo.description} path={termsSeo.path} image={termsSeo.image} imageAlt={termsSeo.imageAlt} />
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
                    <h1>Terms and Conditions</h1>
                    <p className="updated">Last updated: November 14, 2026</p>
                    <p>Please read these terms and conditions carefully before using Our Service.</p>

                    <h2>Interpretation and Definitions</h2>
                    <h3>Interpretation</h3>
                    <p>The words whose initial letters are capitalized have meanings defined under the following conditions. The following definitions shall have the same meaning regardless of whether they appear in singular or in plural.</p>
                    <h3>Definitions</h3>
                    <p>For the purposes of these Terms and Conditions:</p>
                    <ul>
                        <li><p><strong>Application</strong> means the software program provided by the operator for iOS and Android, named Bible. It is listed under that name in the App Store and on Google Play.</p></li>
                        <li><p><strong>Application Store</strong> means the digital distribution service operated by Apple (App Store) or Google (Google Play) from which the Application is downloaded.</p></li>
                        <li><p><strong>Country</strong> refers to: Poland.</p></li>
                        <li><p><strong>Company</strong> (referred to as either "the Company", "We", "Us" or "Our" in these Terms and Conditions) means Maksim Rymasheuski, the individual developer who operates the Service. The Service is not operated by a company or other organization. The operator lives in Poland.</p></li>
                        <li><p><strong>Device</strong> means any device that can access the Service, such as a computer, a cell phone or a digital tablet.</p></li>
                        <li><p><strong>Service</strong> refers to the Application or the Website or both.</p></li>
                        <li><p><strong>Terms and Conditions</strong> (also referred to as "Terms") means these Terms and Conditions, which govern Your access to and use of the Service and form the agreement between You and the Company regarding the Service. If You downloaded the Application from the App Store, Apple's <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">Standard End User License Agreement</a> grants the license to use it, and these Terms also apply. If they conflict about that license, the Standard End User License Agreement applies.</p></li>
                        <li><p><strong>Website</strong> refers to The Bible, accessible from <a href="https://app-bible.com">https://app-bible.com</a>.</p></li>
                        <li><p><strong>You</strong> means the individual accessing or using the Service, or the company, or other legal entity on behalf of which such individual is accessing or using the Service, as applicable.</p></li>
                    </ul>

                    <h2>Acknowledgment</h2>
                    <p>These are the Terms and Conditions governing the use of this Service and the agreement between You and the Company. These Terms and Conditions set out the rights and obligations of all users regarding the use of the Service.</p>
                    <p>Your access to and use of the Service is conditioned on Your acceptance of and compliance with these Terms and Conditions. These Terms and Conditions apply to all visitors, users and others who access or use the Service.</p>
                    <p>By accessing or using the Service You agree to be bound by these Terms and Conditions. If You disagree with any part of these Terms and Conditions then You may not access the Service.</p>
                    <p>Anyone may read and listen to the Bible in the Service. An account, a profile, and a contact message are not intended for anyone under 16. If You are under 16, do not create an account and do not send Us a contact message.</p>
                    <p>Your access to and use of the Service is also subject to Our <Link to="/privacy">Privacy Policy</Link>, which describes how We collect, use, and disclose personal information. Please read Our Privacy Policy carefully before using Our Service.</p>

                    <h2>Accounts</h2>
                    <p>You can create an account with an email address, or by signing in with Google or Apple. The name, age, sex, and country fields can be skipped. The account can be created with an email address alone.</p>
                    <p>You may delete Your account from the profile page on the Website, or from the account settings in the Application. We then delete the account and the information connected with it.</p>
                    <p>On the Website, subscriptions are billed by Paddle. If You delete the account there, We also cancel that Paddle subscription immediately.</p>
                    <p>In the iOS or Android Application, if You have an open subscription billed by Apple or Google Play, the Application tells You so before the account is deleted. You can continue. We then delete the account and the information connected with it. We do not cancel that subscription. You manage it in the Apple ID or Google Play subscription settings. Cancel it there, or the store can keep charging You.</p>

                    <h2>Your content</h2>
                    <p>The Service lets You keep notes, highlights, bookmarks, and prayers in Your account. You keep ownership of that content. You give Us permission to store it and to show it back to You so the Service can operate. We do not publish it to other users.</p>

                    <h2>The Service</h2>
                    <p>The Service is a Bible reader and an audio Bible. You can read and listen, including offline, in 33 languages. The Service has no ads. Basic is free and includes two reading themes.</p>
                    <p>Premium is the same Service with seven additional reading themes, the frescoes, and a personalized verse and prayer each day. Premium is not a separate download. It is access to those features for as long as the subscription lasts. The features included in a plan are shown on the <Link to="/pricing">pricing page</Link> and again before You pay.</p>

                    <h2>Subscriptions</h2>
                    <p>Premium is offered as a monthly plan or a yearly plan. The price, the billing period, and any tax are shown before You pay, in the store You use.</p>
                    <p>A new subscriber who has not used a trial can start a 7-day free trial of the yearly Premium plan. When the trial ends, the yearly subscription starts and the payment method is charged, unless You cancel before the trial ends. If a store requires it, any unused part of a free trial is forfeited when a paid subscription starts.</p>
                    <p>A subscription renews automatically until You cancel it. Cancellation stops the next renewal. You keep Premium until the end of the period that has already been paid for, or until the end of the trial if You cancel during the trial.</p>
                    <ul>
                        <li><p><strong>Website.</strong> Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders. Paddle provides all customer service inquiries and handles returns. You can cancel on the billing page. Paddle does not accept a cancellation, a plan change, or any other change to a subscription in the last 30 minutes before it renews or before the trial ends, so make any change before then.</p></li>
                        <li><p><strong>iPhone.</strong> Apple bills the Apple ID. Payment is charged to the Apple ID at confirmation of purchase. The subscription renews unless You cancel at least 24 hours before the end of the current period. The Apple ID may be charged for renewal within 24 hours before the end of the current period. You can manage and cancel the subscription in the Apple ID subscription settings.</p></li>
                        <li><p><strong>Android.</strong> Google Play bills the payment. The subscription renews until You cancel it in the Google Play subscription settings.</p></li>
                    </ul>

                    <h2>Refunds</h2>
                    <p>Cancelling a subscription is not by itself a refund. A refund is decided by the store that billed You. The details are in the <Link to="/refund">Refund Policy</Link>.</p>
                    <ul>
                        <li><p><strong>Website.</strong> Refunds for purchases on the Website follow the <a href="https://www.paddle.com/legal/refund-policy">Paddle refund policy</a>. To ask for a refund, go to <a href="https://paddle.net">https://paddle.net</a> and choose “Request refund”. If You are a consumer in the European Union or the United Kingdom, You may also have a 14-day right to withdraw, as described in that policy.</p></li>
                        <li><p><strong>iPhone.</strong> Ask Apple for a refund at <a href="https://reportaproblem.apple.com">https://reportaproblem.apple.com</a>. Apple decides the request.</p></li>
                        <li><p><strong>Android.</strong> Ask Google Play for a refund at <a href="https://support.google.com/googleplay/answer/15574897">https://support.google.com/googleplay/answer/15574897</a>. Google decides the request.</p></li>
                    </ul>

                    <h2>Intellectual property</h2>
                    <p>The software, the design of the Service, the logo, and the original text We write are owned by the operator or used under license. The scripture and the historical artworks shown in the Service are not owned by the operator. You may not copy the software or the design of the Service except as the law allows.</p>

                    <h2>Acceptable use</h2>
                    <p>When You use the Service, You agree not to:</p>
                    <ul>
                        <li>use it for anything unlawful or fraudulent</li>
                        <li>send spam, abuse, or threats through the contact form</li>
                        <li>infringe the intellectual property or other rights of anyone</li>
                        <li>copy, scrape, or bulk download the Service or its content by automated means</li>
                        <li>reverse engineer or decompile the software, except as the law allows</li>
                        <li>interfere with the security or operation of the Service, including by uploading malware, probing for vulnerabilities, or overloading it</li>
                        <li>share Your Account or Premium access with others, or get around the limits of a plan</li>
                    </ul>

                    <h2>Links to Other Websites</h2>
                    <p>Our Service may contain links to third-party websites or services that are not owned or controlled by the Company.</p>
                    <p>The Company has no control over, and assumes no responsibility for, the content, privacy policies, or practices of any third-party websites or services. You further acknowledge and agree that the Company shall not be responsible or liable, directly or indirectly, for any damage or loss caused or alleged to be caused by or in connection with the use of or reliance on any such content, goods or services available on or through any such websites or services.</p>
                    <p>We strongly advise You to read the terms and conditions and privacy policies of any third-party websites or services that You visit.</p>
                    <p>Sign-in and payments are provided by Google, Apple, or Paddle. Your use of those services is governed by their own terms and privacy policies.</p>

                    <h2>Termination</h2>
                    <p>We may suspend or close Your Account if You seriously or repeatedly breach these Terms and Conditions, if You use the Service fraudulently or in a way that puts its security or other users at risk, or if the law requires it. Where the law and the situation allow it, We tell You the reason by email first.</p>
                    <p>If We close Your Account for any other reason, or We stop offering the Service, We will tell You at least 30 days in advance.</p>
                    <p>Upon termination, Your right to use the Service will cease. If a paid period has already been paid for, You keep access until that period ends, unless We close the account because You breached these Terms.</p>

                    <h2>Limitation of Liability</h2>
                    <p>Notwithstanding any damages that You might incur, the entire liability of the Company and any of its suppliers under any provision of these Terms and Your exclusive remedy for all of the foregoing shall be limited to the amount actually paid by You through the Service or 100 USD if You haven't purchased anything through the Service.</p>
                    <p>To the maximum extent permitted by applicable law, in no event shall the Company or its suppliers be liable for any special, incidental, indirect, or consequential damages whatsoever (including, but not limited to, damages for loss of profits, loss of data or other information, for business interruption, for personal injury, loss of privacy arising out of or in any way related to the use of or inability to use the Service, third-party software and/or third-party hardware used with the Service, or otherwise in connection with any provision of these Terms), even if the Company or any supplier has been advised of the possibility of such damages and even if the remedy fails of its essential purpose.</p>
                    <p>Some states and countries do not allow the exclusion of implied warranties or the limitation of liability for incidental or consequential damages, which means that some of the above limitations may not apply. In those places, each party's liability will be limited to the greatest extent permitted by law. Nothing in these Terms limits liability that applicable law does not allow to be limited, including mandatory consumer rights.</p>

                    <h2>"AS IS" and "AS AVAILABLE" Disclaimer</h2>
                    <p>The Service is provided to You "AS IS" and "AS AVAILABLE" and with all faults and defects without warranty of any kind. To the maximum extent permitted under applicable law, the Company, on its own behalf and on behalf of its licensors and service providers, expressly disclaims all warranties, whether express, implied, statutory or otherwise, with respect to the Service, including all implied warranties of merchantability, fitness for a particular purpose, title and non-infringement, and warranties that may arise out of course of dealing, course of performance, usage or trade practice. Without limitation to the foregoing, the Company provides no warranty or undertaking, and makes no representation of any kind that the Service will meet Your requirements, achieve any intended results, be compatible or work with any other software, applications, systems or services, operate without interruption, meet any performance or reliability standards or be error free or that any errors or defects can or will be corrected.</p>
                    <p>Without limiting the foregoing, neither the Company nor any of the Company's providers makes any representation or warranty of any kind, express or implied: (i) as to the operation or availability of the Service, or the information, content, and materials or products included thereon; (ii) that the Service will be uninterrupted or error-free; (iii) as to the accuracy, reliability, or currency of any information or content provided through the Service; or (iv) that the Service, its servers, the content, or e-mails sent from or on behalf of the Company are free of viruses, scripts, trojan horses, worms, malware, timebombs or other harmful components.</p>
                    <p>Some jurisdictions do not allow the exclusion of certain types of warranties or limitations on applicable statutory rights of a consumer, so some or all of the above exclusions and limitations may not apply to You. But in such a case the exclusions and limitations set forth in this section shall be applied to the greatest extent enforceable under applicable law.</p>

                    <h2>Governing Law</h2>
                    <p>The laws of Poland, excluding its conflicts of law rules, shall govern these Terms and Your use of the Service. Your use of the Application may also be subject to other local, state, national, or international laws.</p>

                    <h2>Complaints</h2>
                    <p>If the Service does not work as described, or You want to complain about it, write to <a href="mailto:support@app-bible.com">support@app-bible.com</a> or use the <Link to="/contact">contact page</Link>. Describe the problem and include the email address of Your Account. We reply within 14 days of receiving the complaint.</p>
                    <p>Complaints about a payment or a refund are handled by the store that billed You: Paddle on the Website, Apple on iPhone, and Google Play on Android.</p>

                    <h2>Disputes Resolution</h2>
                    <p>If You have any concern or dispute about the Service, You agree to first try to resolve the dispute informally by contacting the Company.</p>

                    <h2>For European Union and United Kingdom Users</h2>
                    <p>If You are a consumer in the European Union or the United Kingdom, You will benefit from any mandatory provisions of the law of the country in which You live.</p>

                    <h2>United States Legal Compliance</h2>
                    <p>You represent and warrant that (i) You are not located in a country that is subject to the United States government embargo, or that has been designated by the United States government as a "terrorist supporting" country, and (ii) You are not listed on any United States government list of prohibited or restricted parties.</p>

                    <h2>Severability and Waiver</h2>
                    <h3>Severability</h3>
                    <p>If any provision of these Terms is held to be unenforceable or invalid, such provision will be changed and interpreted to accomplish the objectives of such provision to the greatest extent possible under applicable law and the remaining provisions will continue in full force and effect.</p>
                    <h3>Waiver</h3>
                    <p>Except as provided herein, the failure to exercise a right or to require performance of an obligation under these Terms shall not affect a party's ability to exercise such right or require such performance at any time thereafter nor shall the waiver of a breach constitute a waiver of any subsequent breach.</p>

                    <h2>Translation Interpretation</h2>
                    <p>These Terms and Conditions may have been translated if We have made them available to You on our Service. You agree that the original English text shall prevail in the case of a dispute.</p>

                    <h2>Changes to These Terms and Conditions</h2>
                    <p>We reserve the right, at Our sole discretion, to modify or replace these Terms at any time. If a revision is material We will make reasonable efforts to provide at least 30 days' notice prior to any new terms taking effect. What constitutes a material change will be determined at Our sole discretion.</p>
                    <p>By continuing to access or use Our Service after those revisions become effective, You agree to be bound by the revised terms. If You do not agree to the new terms, in whole or in part, please stop using the Service.</p>

                    <h2>Contact Us</h2>
                    <p>If You have any questions about these Terms and Conditions, You can contact Us:</p>
                    <ul>
                        <li><p>By email: <a href="mailto:support@app-bible.com">support@app-bible.com</a></p></li>
                        <li><p>By visiting this page on Our Website: <Link to="/contact">https://app-bible.com/contact</Link></p></li>
                    </ul>
                </article>
            ) : (
                <Loader />
            )}
            <Footer />
        </>
    )
}

export default Terms
