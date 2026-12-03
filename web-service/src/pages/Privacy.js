import { useEffect, useState } from "react"
import { Link } from "react-router"

import axios from "axios"
import { requestErrorMessage } from "../utils/requestErrorMessage.js"

import Header from "../components/Header.js"
import Seo, { privacySeo } from "../components/Seo.js"
import Footer from "../components/Footer.js"
import Loader from "../components/Loader.js"
import SignUp from "../components/SignUp.js"
import Login from "../components/Login.js"
import Reset from "../components/Reset.js"
import Error from "../components/Error.js"

import "../styles/Privacy.css"

function Privacy() {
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
            <Seo title={privacySeo.title} description={privacySeo.description} path={privacySeo.path} image={privacySeo.image} imageAlt={privacySeo.imageAlt} />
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
                    <h1>Privacy Policy</h1>
                    <p className="updated">Last updated: November 13, 2026</p>
                    <p>This Privacy Policy describes Our policies and procedures on the collection, use and disclosure of Your information when You use the Service and tells You about Your privacy rights and how the law protects You.</p>
                    <p>We use Your Personal Data to provide and improve the Service. We collect, use, and disclose Your information as described in this Privacy Policy and, where required by applicable law, only where We have a valid legal basis to do so, including Your consent (where consent is required).</p>

                    <h2>Google user data</h2>
                    <p>If You sign in with Google, the Service asks Google for Your email address and Your Google account identifier. Those are the only Google user data We access.</p>
                    <p>We use that Google user data only to create Your account and to sign You in.</p>
                    <p>We store Your email address and Your Google account identifier with Your account. We keep them until You delete the account. You can delete the account on the profile page of the Website or in the account settings of the Application. The steps are on the <Link to="/delete-account">delete account</Link> page. We then delete this Google user data.</p>
                    <p>We do not sell Google user data. We do not use it for advertising. We do not share it, except with the service providers named in this Privacy Policy when they help Us run the account, or where the law requires it.</p>
                    <p>The Bible's use of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>

                    <h2>Interpretation and Definitions</h2>
                    <h3>Interpretation</h3>
                    <p>The words whose initial letters are capitalized have meanings defined under the following conditions. The following definitions shall have the same meaning regardless of whether they appear in singular or in plural.</p>
                    <h3>Definitions</h3>
                    <p>For the purposes of this Privacy Policy:</p>
                    <ul>
                        <li><p><strong>Account</strong> means a unique account created for You to access Our Service or parts of Our Service.</p></li>
                        <li><p><strong>Application</strong> refers to Bible, the software program provided by the operator for iOS and Android. It is listed under that name in the App Store and on Google Play.</p></li>
                        <li><p><strong>Company</strong> (referred to as either "the Company", "We", "Us" or "Our" in this Privacy Policy) means Maksim Rymasheuski, the individual developer who operates the Service. The Service is not operated by a company or other organization. The operator lives in Poland.</p></li>
                        <li><p><strong>Cookies</strong> are small files that are placed on Your computer, mobile device or any other device by a website, containing the details of Your browsing history on that website, among its many uses.</p></li>
                        <li><p><strong>Country/State</strong> refers to: Poland.</p></li>
                        <li><p><strong>Device</strong> means any device that can access the Service, such as a computer, a cell phone or a digital tablet.</p></li>
                        <li><p><strong>Personal Data</strong> (or "Personal Information") is any information that relates to an identified or identifiable individual. We use "Personal Data" and "Personal Information" interchangeably unless a law uses a specific term.</p></li>
                        <li><p><strong>Service</strong> refers to the Application or the Website or both.</p></li>
                        <li><p><strong>Service Provider</strong> means any natural or legal person who processes the data on behalf of the Company. It refers to third-party companies or individuals employed by the Company to facilitate the Service, to provide the Service on behalf of the Company, to perform services related to the Service or to assist the Company in analyzing how the Service is used.</p></li>
                        <li><p><strong>Usage Data</strong> refers to data collected automatically, either generated by the use of the Service or from the Service infrastructure itself (for example, the duration of a page visit).</p></li>
                        <li><p><strong>User</strong> means any individual who accesses or uses the Service.</p></li>
                        <li><p><strong>Website</strong> refers to The Bible, accessible from <a href="https://app-bible.com">https://app-bible.com</a>.</p></li>
                        <li><p><strong>You</strong> means the individual accessing or using the Service, or the company, or other legal entity on behalf of which such individual is accessing or using the Service, as applicable.</p></li>
                    </ul>

                    <h2>Collecting and Using Your Personal Information</h2>
                    <h3>Types of Data Collected</h3>
                    <h4>Personal Data</h4>
                    <p>While using Our Service, We may ask You to provide Us with certain personally identifiable information that can be used to contact or identify You. Personally identifiable information may include, but is not limited to:</p>
                    <ul>
                        <li>Email address</li>
                        <li>First name and last name</li>
                        <li>Age, sex, and country, if You choose to provide them</li>
                        <li>The message You send through the contact form</li>
                        <li>A Google or Apple account identifier, if You sign in with Google or Apple</li>
                        <li>The notes, highlights, bookmarks, and prayers You save in the Application</li>
                        <li>Your reading history, so You can continue reading on another device</li>
                        <li>The topics You choose for the daily verse and prayer, and the verse and prayer created for You</li>
                    </ul>
                    <p>You can skip the name, age, sex, and country fields. The account can be created with an email address alone.</p>
                    <h4>Daily verse and prayer</h4>
                    <p>Premium includes a verse and a prayer each day based on the topics You choose. We create them with OpenAI. OpenAI receives only those topics and the language of the prayer. It does not receive Your name, email address, account identifier, notes, or prayers. When You ask for the prayer in another language, OpenAI receives the text of that daily prayer to translate it.</p>
                    <h4>Payments</h4>
                    <p>Paid plans are billed by the store You use. On the Website, Paddle is the merchant of record and processes the payment. On iPhone, Apple processes the payment through the Apple ID. On Android, Google Play processes the payment. We receive the status of the subscription. We do not collect or store Your card number.</p>
                    <h4>Usage Data</h4>
                    <p>Usage Data is collected automatically when using the Service.</p>
                    <p>Usage Data may include information such as Your Device's Internet Protocol address (e.g. IP address), browser type, browser version, the pages of Our Service that You visit, the time and date of Your visit, the time spent on those pages, unique device identifiers and other diagnostic data.</p>
                    <p>When You access the Service by or through a mobile device, We may collect certain information automatically, including, but not limited to, the type of mobile device You use, Your mobile device's unique ID, the IP address of Your mobile device, Your mobile operating system, the type of mobile Internet browser You use, unique device identifiers and other diagnostic data.</p>
                    <p>We may also collect information that Your browser sends whenever You visit Our Service or when You access the Service by or through a mobile device.</p>
                    <h4>Application analytics</h4>
                    <p>In the iOS and Android applications, We use Firebase, a service provided by Google, to understand how the Application is used and to measure checkouts and conversions. Firebase may process a device or app-instance identifier, the actions You take in the Application, and events that record when a checkout is opened and when a subscription is completed. Firebase analytics runs only after You allow it in the Application, and You can turn it off there at any time. We use this information to operate and improve the Service. We do not use it to show You advertising. Website analytics are separate and are described under Tracking Technologies and Cookies.</p>
                    <h4>Tracking Technologies and Cookies</h4>
                    <p>We use tracking technologies (such as cookies) to track the activity and to improve Our Service. The technologies We use may include:</p>
                    <ul>
                        <li><strong>Cookies or Browser Cookies.</strong> A cookie is a small file placed on Your Device. You can instruct Your browser to refuse all Cookies or to indicate when a Cookie is being sent. However, if You do not accept Cookies, You may not be able to use some parts of Our Service.</li>
                        <li><strong>Web Beacons.</strong> Certain sections of Our Service may contain small electronic files known as web beacons (also referred to as clear gifs, pixel tags, and single-pixel gifs) that permit the Company, for example, to count users who have visited those pages and for other related website statistics (for example, recording the popularity of a certain section and verifying system and server integrity).</li>
                    </ul>
                    <p>Cookies can be "Persistent" or "Session" Cookies. Persistent Cookies remain on Your personal computer or mobile device when You go offline, while Session Cookies are deleted as soon as You close Your web browser.</p>
                    <p>Where required by law, We use non-essential cookies (that is, Cookies other than the Necessary / Essential Cookies described below) only with Your consent. You can withdraw or change Your consent at any time using Our cookie preferences tool or through Your browser settings. Withdrawing consent does not affect the lawfulness of processing based on consent before its withdrawal.</p>
                    <p>Cookiebot asks for that choice on the Website and stores it. Google Analytics loads only after You accept statistics cookies. If You decline, nothing is sent to Google Analytics.</p>
                    <p>We use both Session and Persistent Cookies for the purposes set out below:</p>
                    <ul>
                        <li>
                            <p><strong>Necessary / Essential Cookies</strong></p>
                            <p>Type: Session Cookies</p>
                            <p>Administered by: Us</p>
                            <p>Purpose: These Cookies are essential to provide You with services available through the Website and to enable You to use some of its features. They help to authenticate users and prevent fraudulent use of user accounts. Without these Cookies, the services that You have asked for cannot be provided, and We only use these Cookies to provide You with those services.</p>
                        </li>
                        <li>
                            <p><strong>Cookies Policy / Notice Acceptance Cookies</strong></p>
                            <p>Type: Persistent Cookies</p>
                            <p>Administered by: Cookiebot</p>
                            <p>Purpose: These Cookies identify whether users have accepted the use of cookies on the Website and record the consent choices You have made, so that We can honor those choices on future visits.</p>
                        </li>
                        <li>
                            <p><strong>Statistics Cookies</strong></p>
                            <p>Type: Persistent Cookies</p>
                            <p>Administered by: Google Analytics</p>
                            <p>Purpose: These Cookies help Us understand how the Website is used, including sign-in, contact-form submissions, and checkout. They are set only after You accept statistics cookies.</p>
                        </li>
                    </ul>

                    <h3>Use of Your Personal Data</h3>
                    <p>The Company may use Personal Data for the following purposes:</p>
                    <ul>
                        <li><p><strong>To provide and maintain Our Service</strong>, including to monitor the usage of Our Service.</p></li>
                        <li><p><strong>To manage Your Account:</strong> to manage Your registration as a user of the Service. The Personal Data You provide can give You access to different functionalities of the Service that are available to You as a registered user.</p></li>
                        <li><p><strong>For the performance of a contract:</strong> to provide the account and the subscription You choose. The payment contract is with Paddle, Apple, or Google, depending on where You subscribe.</p></li>
                        <li><p><strong>To contact You:</strong> to send account email, such as a verification code or a password reset. We do not send marketing email, and We do not send text messages.</p></li>
                        <li><p><strong>To manage Your requests:</strong> to attend and manage Your requests to Us, including messages sent through the contact form.</p></li>
                        <li><p><strong>If the Service is transferred:</strong> We may use Your Personal Data to evaluate or carry out a sale or other transfer of the Service, in which Personal Data held about users is among what is transferred.</p></li>
                        <li><p><strong>For other purposes:</strong> We may use Your information for other purposes, such as data analysis, identifying usage trends, and evaluating and improving Our Service and Your experience.</p></li>
                    </ul>
                    <p>We may share Your Personal Data in the following situations:</p>
                    <ul>
                        <li>
                            <p><strong>With Service Providers:</strong> We may share Your Personal Data with Service Providers to host and run the Service, to monitor and analyze its use, to process a subscription, and to contact You about Your Account. Those providers are:</p>
                            <ul>
                                <li>Google: sign-in, Google Analytics on the Website, Firebase in the iOS and Android applications, and Google Play payments</li>
                                <li>Apple: sign-in and App Store payments</li>
                                <li>Paddle: Website payments, as the merchant of record</li>
                                <li>OpenAI: creating and translating the daily verse and prayer, as described above</li>
                                <li>Resend: sending account email, such as a verification code or a password reset</li>
                                <li>DigitalOcean: hosting Our servers, database, logs, and backups</li>
                                <li>Backblaze: hosting the files of the Website</li>
                                <li>Cloudflare: delivering the Website, carrying the connection to Our servers, and protecting them from attacks</li>
                                <li>Cookiebot: cookie consent on the Website</li>
                            </ul>
                        </li>
                        <li><strong>If the Service is transferred:</strong> We may share or transfer Your Personal Data if the Service is sold or otherwise transferred to another person, including during negotiations of that transfer.</li>
                        <li><strong>With Your consent:</strong> We may disclose Your Personal Data for any other purpose with Your consent.</li>
                    </ul>

                    <h3>Legal basis for processing</h3>
                    <p>If the GDPR or UK GDPR applies to You, We rely on the following legal bases:</p>
                    <ul>
                        <li><p><strong>Performance of a contract</strong> (Article 6(1)(b) GDPR): to create and run Your Account, to sign You in with an email address, Google, or Apple, to send account email such as a verification code or a password reset, to keep Your notes, highlights, bookmarks, prayers, reading history, and topics in Your Account and in sync across Your devices, to create Your daily verse and prayer, and to provide the subscription You choose.</p></li>
                        <li><p><strong>Consent</strong> (Article 6(1)(a) GDPR): to store the name, age, sex, and country You choose to add to Your profile, to run Google Analytics and statistics cookies on the Website, and to run Firebase analytics in the Application. You can withdraw consent at any time by removing those profile fields, by changing Your choice in the cookie preferences tool, or by turning off analytics in the Application.</p></li>
                        <li><p><strong>Legitimate interests</strong> (Article 6(1)(f) GDPR): to answer messages sent through the contact form, to keep the Service secure and prevent fraud and abuse, to keep server logs, and to carry out a sale or other transfer of the Service. You can object to processing based on legitimate interests by contacting Us.</p></li>
                        <li><p><strong>Legal obligation</strong> (Article 6(1)(c) GDPR): to keep or disclose information when a law requires it.</p></li>
                    </ul>

                    <h3>Your notes, prayers, and reading history</h3>
                    <p>We store Your notes, highlights, bookmarks, prayers, reading history, and topics only because You choose to save them. We use them only to show them back to You, to keep them in sync across Your devices, and to create Your daily verse and prayer. We do not use them for advertising, analytics, or profiling. We do not sell them, and We do not share them, except that the topics are sent to OpenAI without Your identity, as described above.</p>
                    <p>You can delete notes, highlights, bookmarks, and prayers in the Application at any time, or delete Your Account to remove all of this information.</p>

                    <h3>Retention of Your Personal Data</h3>
                    <p>The Company will retain Your Personal Data only for as long as is necessary for the purposes set out in this Privacy Policy. We will retain and use Your Personal Data to the extent necessary to comply with Our legal obligations (for example, if We are required to retain Your data to comply with applicable laws), resolve disputes, and enforce Our legal agreements and policies.</p>
                    <p>Where possible, We apply shorter retention periods and/or reduce identifiability by deleting, aggregating, or anonymizing data. Unless otherwise stated, the retention periods below are maximum periods ("up to") and We may delete or anonymize data sooner when it is no longer needed for the relevant purpose. We apply different retention periods to different categories of Personal Data based on the purpose of processing and legal obligations:</p>
                    <ul>
                        <li>
                            <p>Account Information</p>
                            <ul>
                                <li>User Accounts: kept while the Account exists. When You delete the Account, We delete it right away, together with the information connected with it: Your profile, Your Google or Apple account identifier, Your notes, highlights, bookmarks, prayers, reading history, topics, daily verse and prayer, and the status of Your subscription.</li>
                                <li>Database backups: up to 30 days. A deleted Account can remain in a backup until that backup is deleted.</li>
                            </ul>
                        </li>
                        <li>
                            <p>Customer Support Data</p>
                            <ul>
                                <li>Support tickets and correspondence: up to 24 months from the date of ticket closure to resolve follow-up inquiries, track service quality, and defend against potential legal claims. Contact messages are not connected to the Account, so deleting the Account does not delete them. You can ask Us to delete them.</li>
                            </ul>
                        </li>
                        <li>
                            <p>Usage Data</p>
                            <ul>
                                <li>Website analytics data: up to 14 months from the date of collection.</li>
                                <li>Application analytics events collected through Firebase: for as long as needed to understand use, checkouts, and conversions, and no longer than 14 months.</li>
                                <li>Server logs: up to 21 days for security monitoring and troubleshooting.</li>
                            </ul>
                        </li>
                    </ul>
                    <p>We may retain Personal Data beyond the periods stated above where a law requires it, where it is necessary to establish, exercise, or defend legal claims, where You ask Us to keep specific information, or where a copy remains in a backup that is deleted on its normal schedule.</p>
                    <p>You may request information about how long We will retain Your Personal Data by contacting Us.</p>
                    <p>When retention periods expire, We securely delete or anonymize Personal Data. Residual copies may remain in encrypted backups for a limited period and are not restored except for security, disaster recovery, or legal compliance.</p>

                    <h3>Transfer of Your Personal Data</h3>
                    <p>Your information, including Personal Data, is processed in Poland and in any other places where the parties involved in the processing are located. This means that this information may be transferred to — and maintained on — computers located outside of Your state, province, country or other governmental jurisdiction where the data protection laws may differ from those of Your jurisdiction.</p>
                    <p>We and Our Service Providers may process Personal Data outside the European Economic Area. Where the European Commission has decided that a country protects Personal Data adequately, We rely on that decision. Otherwise We rely on the EU–U.S. Data Privacy Framework where the provider is certified under it, or on the Standard Contractual Clauses approved by the European Commission.</p>
                    <p>Where required by applicable law, We will ensure that international transfers of Your Personal Data are subject to appropriate safeguards and, where relevant, supplementary measures. The Company will take all steps reasonably necessary to ensure that Your data is treated securely and in accordance with this Privacy Policy and no transfer of Your Personal Data will take place to an organization or a country unless there are adequate controls in place, including the security of Your data and other personal information.</p>

                    <h3>Delete Your Personal Data</h3>
                    <p>You have the right to delete or request that We assist in deleting the Personal Data that We have collected about You.</p>
                    <p>Our Service may give You the ability to delete certain information about You from within the Service.</p>
                    <p>You may update, amend, or delete Your information at any time by signing in to Your Account, if You have one, and visiting the account settings section that allows You to manage Your personal information. You may also contact Us to request access to, correct, or delete any Personal Data that You have provided to Us.</p>
                    <p>Please note, however, that We may need to retain certain information when We have a legal obligation or lawful basis to do so.</p>

                    <h3>Your rights in the European Economic Area and the United Kingdom</h3>
                    <p>If the GDPR or UK GDPR applies to You, You can ask Us to:</p>
                    <ul>
                        <li>give You access to the Personal Data We hold about You</li>
                        <li>correct inaccurate Personal Data</li>
                        <li>delete Personal Data, in the cases the law provides</li>
                        <li>restrict or object to certain processing</li>
                        <li>receive Personal Data You provided, in a portable format</li>
                        <li>withdraw consent, where processing is based on consent</li>
                    </ul>
                    <p>You can also lodge a complaint with the President of the Personal Data Protection Office (UODO) in Poland, or with the supervisory authority of Your country. These rights do not replace the deletion control in the account settings.</p>

                    <h3>Disclosure of Your Personal Data</h3>
                    <h4>Business Transactions</h4>
                    <p>If the Service is sold or transferred to another person, Your Personal Data may be transferred. We will provide notice before Your Personal Data is transferred and becomes subject to a different Privacy Policy.</p>
                    <h4>Law Enforcement</h4>
                    <p>Under certain circumstances, the Company may disclose Your Personal Data if required to do so by law or in response to valid requests by public authorities (e.g. a court or a government agency).</p>
                    <h4>Other Legal Requirements</h4>
                    <p>The Company may disclose Your Personal Data in the good-faith belief that such action is necessary to:</p>
                    <ul>
                        <li>Comply with a legal obligation</li>
                        <li>Protect and defend the rights or property of the Company</li>
                        <li>Prevent or investigate possible wrongdoing in connection with the Service</li>
                        <li>Protect the personal safety of Users of the Service or the public</li>
                        <li>Protect against legal liability</li>
                    </ul>

                    <h3>Security of Your Personal Data</h3>
                    <p>The security of Your Personal Data is important to Us, but remember that no method of transmission over the Internet, or method of electronic storage, is 100% secure. While We strive to use commercially reasonable means to protect Your Personal Data, We cannot guarantee its absolute security.</p>

                    <h2>Children's and Minors' Privacy</h2>
                    <p>Anyone may read and listen to the Bible in the Service. The Service is a general audience service. It is not directed to children, and it is not a children's product.</p>
                    <p>We do not knowingly collect Personal Information from anyone under the age of 16. An account, a profile, a contact message, and application analytics are not intended for anyone under 16. If We learn that We have collected Personal Information from anyone under 16, We will delete that information as soon as reasonably possible.</p>
                    <p>If You are a parent or guardian and You believe Your child has provided Us with Personal Information, please contact Us.</p>
                    <p>Some countries and states set a higher age at which an individual can consent to the processing of their own Personal Information. Where We rely on consent as a legal basis and the law applicable to a User sets an age higher than 16, We may require the consent of that User's parent or guardian before We collect and use their Personal Information.</p>

                    <h2>Links to Other Websites</h2>
                    <p>Our Service may contain links to other websites that are not operated by Us. If You click on a third-party link, You will be directed to that third party's site. We strongly advise You to review the Privacy Policy of every site You visit.</p>
                    <p>We have no control over and assume no responsibility for the content, privacy policies or practices of any third-party sites or services.</p>

                    <h2>Changes to this Privacy Policy</h2>
                    <p>We may update Our Privacy Policy from time to time. We post the new Privacy Policy on this page and update the "Last updated" date at the top of this Privacy Policy.</p>
                    <p>If a change is material, We will let You know by email or by a prominent notice on Our Service before the change takes effect. Other changes take effect when they are posted on this page.</p>
                    <p>You are advised to review this Privacy Policy periodically for any changes.</p>

                    <h2>Contact Us</h2>
                    <p>If You have any questions about this Privacy Policy, You can contact Us:</p>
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

export default Privacy
