import { useState, useEffect, useRef } from "react"
import { Link  } from "react-router"
import { useNavigate, useLocation } from "react-router-dom"

import Header from "../components/Header.js"
import Seo, { pricingSeo } from "../components/Seo.js"
import Footer from "../components/Footer.js"
import Error from "../components/Error.js"
import Loader from "../components/Loader.js"
import PopUp from "../components/PopUp.js"
import SignUp from "../components/SignUp.js"
import Login from "../components/Login.js"
import Reset from "../components/Reset.js"
import PersonalInfo from "../components/PersonalInfo.js"

import FreeColors from "../assets/FreeColors.svg"
import Audio from "../assets/Audio.svg"
import Planet from "../assets/Planet.svg"
import Free from "../assets/Free.svg"
import Noads from "../assets/No ads.svg"
import PaidColors from "../assets/PaidColors.svg"
import PersonalContent from "../assets/PersonalContent.svg"
import SectionArrow from "../assets/SectionArrow.svg"

import "../styles/Pricing.css"

import axios from "axios"
import { requestErrorMessage } from "../utils/requestErrorMessage.js"

import { updater, paddle, markCheckout } from "../utils/initializePaddle.js"

function Pricing() {
    const locationHash = useLocation().hash
    const [isAdmin, setIsAdmin] = useState(false)
    const [isUserLoggedIn, setIsUserLoggedIn] = useState(false)
    const [isLoaded, setIsLoaded] = useState(false)
    const [userData, setUserData] = useState({})
    const [subscriptionData, setSubscriptionData] = useState({})
    const [isNoSubscription, setIsNoSubscription] = useState(true)
    const [isScheduledChange, setIsScheduledChange] = useState(false)
    const [subscriptionStatus, setSubscriptionStatus] = useState("")
    const [isSubscriptionLoadingError, setIsSubscriptionLoadingError] = useState(false)
    const [error, setError] = useState({})
    const [isError, setIsError] = useState(false)
    const [monthlyChecked, setMonthlyChecked] = useState(false)
    const [billingCycle, setBillingCycle] = useState("year")
    // const [thematicalPriceLabel, setThematicalPriceLabel] = useState("")
    // const [advancedPriceLabel, setAdvancedPriceLabel] = useState("")
    const [premiumPriceLabel, setPremiumPriceLabel] = useState("")
    const [isPopUp, setIsPopUp] = useState(false)
    const [selectedPlanForUpgrade, setSelectedPlanForUpgrade] = useState("")

    const [cachedMonthly, setCachedMonthly] = useState()
    const [cachedYearly, setCachedYearly] = useState()
    const trialUsedRef = useRef(false)
    trialUsedRef.current = Boolean(userData.is_free_trial_used)
    const [isSignUp, setIsSignUp] = useState(false)
    const [isLogin, setIsLogin] = useState(false)
    const [isReset, setIsReset] = useState(false)
    const [isPersonalInfo, setIsPersonalInfo] = useState(false)
    const [openFaq, setOpenFaq] = useState(null)

    const navigate = useNavigate()

    function toggleFaq(id) {
        setOpenFaq((current) => (current === id ? null : id))
    }

    const handleSignUp = () => {
        setIsSignUp(true)
    }

    let customerInfo = {
        email: userData.email,
        uuid: userData.uuid
    }

    let premium = process.env.REACT_APP_PREMIUM_PRODUCT_ID

    let monthItems = [
        {
            quantity: 1,
            priceId: process.env.REACT_APP_MONTHLY_PRICE_ID
        }
    ]

    let yearItems = [
        userData.is_free_trial_used ? {
            quantity: 1,
            priceId: process.env.REACT_APP_YEARLY_PRICE_ID
        } : {
            quantity: 1,
            priceId: process.env.REACT_APP_FREE_TRIAL_YEARLY_PRICE_ID
        }
    ]

    const askPopUp = (event) => {
        setSelectedPlanForUpgrade(+event.target.value)
        setIsPopUp(true)
    }

    const handlePopUpAction = (event) => {
        if (event.target.innerText === "Cancel") {
            setIsPopUp(false)
        } else {
            setIsPopUp(false)
            upgradePlan()
        }
    }

    const getProfile = async (controller = {}) => {
        axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/profile`, {
                signal: controller.signal,
                withCredentials: true
            }
        ).then(data => {
            setIsUserLoggedIn(true)
            setIsPersonalInfo(!data.data.data[0].personal_info)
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

    const authMe = async (controller = {}) => {
        setIsLoaded(false)

        axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/authMe`, {
                signal: controller.signal,
                withCredentials: true
            }
        ).then(data => {
            setIsUserLoggedIn(true)
            setUserData(data.data.data[0])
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

    const getSubscription = async (controller = {}) => {
        setIsLoaded(false)

        axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/customer/getSubscription`, {
                withCredentials: true,
                signal: controller.signal
            }
        ).then(data => {
            if (data.data.data) {
                setSubscriptionData(data.data.data.data)
                setSubscriptionStatus(data.data.data.data.status)
                setIsNoSubscription(false)
                
                const storeManaged = data.data.data.data.billing_provider === "google" || data.data.data.data.billing_provider === "apple"

                if (data.data.data.data.scheduled_change || (storeManaged && data.data.data.data.status !== "canceled")) {
                    setIsScheduledChange(true)
                } else {
                    setIsScheduledChange(false)
                }
            }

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

            setIsSubscriptionLoadingError(true)
        })
    }

    const upgradePlan = async () => {
        window.scroll(0, 0)
        setIsLoaded(false)

        axios.patch(`${process.env.REACT_APP_BACKEND_URL}/api/customer/upgradePlan`, 
            {
                proration_billing_mode: "prorated_immediately",
                items: [{
                    quantity: 1,
                    price_id: monthlyChecked ?
                        process.env.REACT_APP_MONTHLY_PRICE_ID :
                        process.env.REACT_APP_YEARLY_PRICE_ID
                }],
                on_payment_failure: "prevent_change"
            },
            {
                withCredentials: true
            },
        ).then(data => {
            setTimeout(() => {
                updater.updateData()
                setIsLoaded(true)
            }, 5000)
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

    updater.updateData = (controller = {}) => {
        authMe(controller)
        getProfile(controller)
        getSubscription(controller)
        getPrices()
    }

    useEffect(() => {
        if (!(locationHash === "#FAQs" || locationHash === "#FreeTrial")) window.scroll(0, 0)

        const controller = new AbortController()
        
        updater.updateData(controller)

        return () => controller.abort()
    }, [])

    const changeBillingCycle = (event) => {
        const cycle = event.target.value.split("-").at(-1)
        if (cycle === "month") {
            setMonthlyChecked(true)
            setBillingCycle("month")
        } else {
            setMonthlyChecked(false)
            setBillingCycle("year")
        }
        
        getPrices(cycle)
    }

    const setPrices = (items) => items.forEach(item => {
        // if (item.product.id === thematical) {
        //     setThematicalPriceLabel(item.formattedTotals.total)
        // } else if (item.product.id === advanced) {
        //     setAdvancedPriceLabel(item.formattedTotals.total)
        // } else 
        if (item.product.id === premium) {
            setPremiumPriceLabel(item.totals.tax > 0 ?
                item.formattedTotals.total : 
                item.formattedTotals.subtotal
            )
        }
    })

    const getPrices = async (billingCycle, ignoreCache) => {
        const cycle = billingCycle ? billingCycle : (monthlyChecked ? "month" : "year")
        if (!ignoreCache && cycle === "month" && cachedMonthly) {
            setPrices(cachedMonthly)
            return
        } else if (!ignoreCache && cycle === "year" && cachedYearly) {
            setPrices(cachedYearly)
            return
        }
        const itemsList = cycle === "month" ? monthItems : yearItems
        const trialUsedAtRequest = Boolean(userData.is_free_trial_used)
        
        const request = {
            items: itemsList,
        }

        if (!paddle) return

        paddle
        .PricePreview(request)
        .then(result => {
            if (trialUsedAtRequest !== trialUsedRef.current) return

            let items = result.data.details.lineItems

            setPrices(items)
            cycle === "month" ? setCachedMonthly(items) : setCachedYearly(items)
        })
        .catch(error => {
            console.error(error)
        })
    }

    useEffect(() => {
        if (!userData.uuid) return
        getPrices(monthlyChecked ? "month" : "year", true)
    }, [userData.is_free_trial_used, userData.uuid])

    const openCheckout = (event) => {
        if (
            (subscriptionData.billing_provider === "google" || subscriptionData.billing_provider === "apple")
            && subscriptionStatus !== "canceled"
        ) {
            return
        }

        if (!paddle) return

        markCheckout("subscription")
        const index = +event.target.value
        
        if (monthlyChecked) {
            paddle.Checkout.open({
                settings: {
                    allowLogout: false
                },
                items: [monthItems[index]],
                customer: {email: customerInfo.email},
                customData: {uuid: customerInfo.uuid}
            })

        } else if (!monthlyChecked) {
            paddle.Checkout.open({
                settings: {
                    allowLogout: false
                },
                items: [yearItems[index]],
                customer: {email: customerInfo.email},
                customData: {uuid: customerInfo.uuid}
            })

        }

    }

    return (
        <>
            <Seo title={pricingSeo.title} description={pricingSeo.description} path={pricingSeo.path} image={pricingSeo.image} imageAlt={pricingSeo.imageAlt} />
            <PersonalInfo isOpen={isPersonalInfo} setIsLogin={setIsLogin} setIsUserLoggedIn={setIsUserLoggedIn} onClose={() => setIsPersonalInfo(false)} />
            <Reset isOpen={isReset} onClose={() => setIsReset(false)}/>
            <SignUp isOpen={isSignUp} setIsSignUp={setIsSignUp} setIsLogin={setIsLogin} onClose={() => setIsSignUp(false)}/>
            <Login isOpen={isLogin} setIsLogin={setIsLogin} setIsSignUp={setIsSignUp} setIsReset={setIsReset} onClose={() => setIsLogin(false)}/>
            <PopUp isOpen={isPopUp} onClose={() => setIsPopUp(false)} actionHandler={handlePopUpAction} title={"Update"} content={"Your subscription will be updated and your account will be charged/credited immediately. These changes are irreversible. \n\n Are you sure you want to proceed?"}/>
            <Header isAdmin={isAdmin} isUserLoggedIn={isUserLoggedIn} currentPage={"pricing"} hideElement={"signup"} setIsSignUp={setIsSignUp} setIsLogin={setIsLogin}/>
            {isError ? (
                <Error message={error} cancelMessage={setIsError}/>
            ) : (
                <></>
            )}
            <div className="pricing-content">
                <div className="title">
                    <h1>Choose your plan</h1>
                </div>
                <div className="pricing-toggle">
                    <input type="radio" name="plan" value="month" onChange={changeBillingCycle} checked={monthlyChecked} id="Monthly"/><label htmlFor="Monthly">Monthly</label>
                    <input type="radio" name="plan" value="year" onChange={changeBillingCycle} checked={!monthlyChecked} id="Yearly"/><label htmlFor="Yearly">Yearly</label>
                </div>
                {isLoaded ? (
                    <div className="pricing-grid">
                        <div className="plan free">
                            <div className="plan-name">
                                <h3>Basic</h3>
                            </div>
                            <div className="plan-price">
                                <p className="price-figure" id="basic-price">Free</p>
                            </div>
                            {isUserLoggedIn ? (
                                <button  className="plan-buy" style={(!isNoSubscription && subscriptionStatus !== "canceled") || isSubscriptionLoadingError ? {visibility: "hidden"} : {}}>
                                    Current
                                </button>
                            ) : (
                                <button onClick={handleSignUp} className="plan-buy">
                                    Sign up
                                </button>
                            )}

                            <div className="features">
                                <div>
                                    <img src={Noads} alt="No ads"/>
                                    <p>No ads</p>
                                </div>
                                <div>
                                    <img src={Free} alt="Free"/>
                                    <p>Free</p>
                                </div>
                                <div>
                                    <img src={Audio} alt="Audio"/>
                                    <p>Audio<br/>Bible</p>
                                </div>
                                <div>
                                    <img src={FreeColors} alt="Colors"/>
                                    <p>2 Themes</p>
                                </div>
                                <div>
                                    <img src={Planet} alt="Planet"/>
                                    <p>33 languages</p>
                                </div>
                            </div>
                        </div>
                        {/* <div className="plan thematical">
                            <div className="plan-name">
                                <h3>Thematical</h3>
                            </div>
                            <div className="pricing-toggle">
                                <input type="radio" name="thematical-plan" value="thematical-month" onChange={changeBillingCycle} checked={monthlyChecked} id="ThematicalMonthly"/><label htmlFor="ThematicalMonthly">Monthly</label>
                                <input type="radio" name="thematical-plan" value="thematical-year" onChange={changeBillingCycle} checked={!monthlyChecked} id="ThematicalYearly"/><label htmlFor="ThematicalYearly">Yearly</label>
                            </div>
                            <div className="plan-price">
                                <h1 id="thematical-price">{thematicalPriceLabel || "Unavailable"}</h1>
                            </div>
                            {isUserLoggedIn ? (
                                isNoSubscription || subscriptionStatus === "canceled" ? (
                                    <button  className="plan-buy" style={isSubscriptionLoadingError ? {visibility: "hidden"} : {}}  onClick={openCheckout} value="0">
                                        Buy now
                                    </button>
                                ) : (
                                    subscriptionData.items[0].product.name === "Thematical" ? (
                                        subscriptionData.billing_cycle.interval === "month" ? (
                                            monthlyChecked ? (
                                                <button  className="plan-buy">
                                                    Current
                                                </button>
                                            ) : (
                                                <button  className="plan-buy" onClick={askPopUp} value="0" style={isScheduledChange || subscriptionStatus === "paused" || subscriptionStatus === "past_due" || subscriptionStatus === "trialing" ? {visibility: "hidden"} : {}}>
                                                    Upgrade
                                                </button>
                                            )

                                        ) : (
                                            monthlyChecked ? (
                                                <button  className="plan-buy" onClick={askPopUp} value="0" style={isScheduledChange || subscriptionStatus === "paused" || subscriptionStatus === "past_due" || subscriptionStatus === "trialing" ? {visibility: "hidden"} : {}}>
                                                    Downgrade
                                                </button>
                                            ) : (
                                                <button  className="plan-buy">
                                                    Current
                                                </button>
                                            )

                                        )
                                    ) : (
                                        <button  className="plan-buy" style={{visibility: "hidden"}}>
                                            --
                                        </button>                           
                                    )
                                )
                            ) : (
                                <button onClick={handleSignUp} className="plan-buy">
                                    Sign up
                                </button>
                            )}
                            <div className="features">
                                <div>
                                    <h3>Basic</h3>
                                </div>
                                <div>
                                    <h1>+</h1>
                                </div>
                                <div>
                                    <img src={PaidColors} alt="Colors"/>
                                    <h3>7 Themes</h3>
                                </div>
                            </div>
                        </div>
                        <div className="plan advanced">
                            <div className="plan-name">
                                <h3>Advanced</h3>
                            </div>
                            <div className="pricing-toggle">
                                <input type="radio" name="advanced-plan" value="advanced-month" onChange={changeBillingCycle} checked={monthlyChecked} id="AdvancedMonthly"/><label htmlFor="AdvancedMonthly">Monthly</label>
                                <input type="radio" name="advanced-plan" value="advanced-year" onChange={changeBillingCycle} checked={!monthlyChecked} id="AdvancedYearly"/><label htmlFor="AdvancedYearly">Yearly</label>
                            </div>
                            <div className="plan-price">
                                <h1 id="advanced-price">{advancedPriceLabel || "Unavailable"}</h1>
                            </div>
                            {isUserLoggedIn ? (
                                isNoSubscription || subscriptionStatus === "canceled" ? (
                                    <button  className="plan-buy" style={isSubscriptionLoadingError ? {visibility: "hidden"} : {}}  onClick={openCheckout} value="1">
                                        Buy now
                                    </button>
                                ) : (
                                    subscriptionData.items[0].product.name === "Advanced" ? (
                                        subscriptionData.billing_cycle.interval === "month" ? (
                                            monthlyChecked ? (
                                                <button  className="plan-buy">
                                                    Current
                                                </button>
                                            ) : (
                                                <button  className="plan-buy" onClick={askPopUp} value="1" style={isScheduledChange || subscriptionStatus === "paused" || subscriptionStatus === "past_due" || subscriptionStatus === "trialing" ? {visibility: "hidden"} : {}}>
                                                    Upgrade
                                                </button>
                                            )

                                        ) : (
                                            monthlyChecked ? (
                                                <button  className="plan-buy" onClick={askPopUp} value="1" style={isScheduledChange || subscriptionStatus === "paused" || subscriptionStatus === "past_due" || subscriptionStatus === "trialing" ? {visibility: "hidden"} : {}}>
                                                    Downgrade
                                                </button>
                                            ) : (
                                                <button  className="plan-buy">
                                                    Current
                                                </button>
                                            )

                                        )
                                    ) : (
                                        subscriptionData.items[0].product.name === "Thematical" ? (
                                            subscriptionData.billing_cycle.interval === "month" ? (
                                                <button  className="plan-buy" onClick={askPopUp} value="1" style={isScheduledChange || subscriptionStatus === "paused" || subscriptionStatus === "past_due" || subscriptionStatus === "trialing" ? {visibility: "hidden"} : {}}>
                                                    Upgrade
                                                </button>
                                            ) : (
                                                monthlyChecked ? (
                                                    <button  className="plan-buy" onClick={askPopUp} value="1" style={isScheduledChange || subscriptionStatus === "paused" || subscriptionStatus === "past_due" || subscriptionStatus === "trialing" ? {visibility: "hidden"} : {}}>
                                                        Downgrade
                                                    </button>
                                                ) : (
                                                    <button  className="plan-buy" onClick={askPopUp} value="1" style={isScheduledChange || subscriptionStatus === "paused" || subscriptionStatus === "past_due" || subscriptionStatus === "trialing" ? {visibility: "hidden"} : {}}>
                                                        Upgrade
                                                    </button>
                                                )

                                            )
                                        ) : (
                                            <button  className="plan-buy" style={{visibility: "hidden"}}>
                                                --
                                            </button>
                                        )
                                    )
                                )
                            ) : (
                                <button onClick={handleSignUp} className="plan-buy">
                                    Sign up
                                </button>
                            )}
                            <div className="features">
                                <div>
                                    <h3>Thematical</h3>
                                </div>
                                <div>
                                    <h1>+</h1>
                                </div>
                                <div>
                                    <img src={PersonalContent} alt="Custom"/>
                                </div>   
                            </div>
                        </div> */}
                        <div className="plan premium" id="FreeTrial">
                            <div className="plan-name">
                                <h3>Premium</h3>
                            </div>
                            <div className="pricing-toggle">
                                <input type="radio" name="premium-plan" value="premium-month" onChange={changeBillingCycle} checked={monthlyChecked} id="PremiumMonthly"/><label htmlFor="PremiumMonthly">Monthly</label>
                                <input type="radio" name="premium-plan" value="premium-year" onChange={changeBillingCycle} checked={!monthlyChecked} id="PremiumYearly"/><label htmlFor="PremiumYearly">Yearly</label>
                            </div>
                            <div className="plan-price">
                                <p className="price-figure" id="premium-price">{premiumPriceLabel || "Unavailable"}</p>
                            </div>
                            {isUserLoggedIn ? (
                                isNoSubscription || subscriptionStatus === "canceled"  ? (
                                    <button  className="plan-buy" style={isSubscriptionLoadingError || !premiumPriceLabel ? {visibility: "hidden"} : {}}  onClick={openCheckout} value="0">
                                        {!userData.is_free_trial_used && !monthlyChecked ? "7-day free trial" : "Buy now"}
                                    </button>
                                ) : (
                                    subscriptionData.items[0].product.name === "Premium" ? (
                                        subscriptionData.billing_cycle.interval === "month" ? (
                                            monthlyChecked ? (
                                                <button  className="plan-buy" style={!premiumPriceLabel ? {visibility: "hidden"} : {}}>
                                                    Current
                                                </button>
                                            ) : (
                                                <button  className="plan-buy" onClick={askPopUp} value="0" style={isScheduledChange || subscriptionStatus === "paused" || subscriptionStatus === "past_due" || subscriptionStatus === "trialing" || !premiumPriceLabel ? {visibility: "hidden"} : {}}>
                                                    Upgrade
                                                </button>
                                            )
                                        ) : (
                                            monthlyChecked ? (
                                                <button  className="plan-buy" onClick={askPopUp} value="0" style={isScheduledChange || subscriptionStatus === "paused" || subscriptionStatus === "past_due" || subscriptionStatus === "trialing" || !premiumPriceLabel ? {visibility: "hidden"} : {}}>
                                                    Downgrade
                                                </button>
                                            ) : (
                                                <button  className="plan-buy" style={!premiumPriceLabel ? {visibility: "hidden"} : {}}>
                                                    Current
                                                </button>
                                            )

                                        )
                                    ) : (
                                        subscriptionData.billing_cycle.interval === "month" ? (
                                            <button  className="plan-buy" onClick={askPopUp} value="0" style={subscriptionStatus === "paused" || subscriptionStatus === "past_due" || subscriptionStatus === "trialing" || isScheduledChange || !premiumPriceLabel ? {visibility: "hidden"} : {}}>
                                                Upgrade
                                            </button>
                                        ) : (
                                            monthlyChecked ? (
                                                <button  className="plan-buy" onClick={askPopUp} value="0" style={subscriptionStatus === "paused" || subscriptionStatus === "past_due" || subscriptionStatus === "trialing" || isScheduledChange || !premiumPriceLabel ? {visibility: "hidden"} : {}}>
                                                    Downgrade
                                                </button>
                                            ) : (
                                                <button  className="plan-buy" onClick={askPopUp} value="0" style={subscriptionStatus === "paused" || subscriptionStatus === "past_due" || subscriptionStatus === "trialing" || isScheduledChange || !premiumPriceLabel ? {visibility: "hidden"} : {}}>
                                                    Upgrade
                                                </button>
                                            )
                                        )
                                    )
                                )
                            ) : (
                                <button onClick={handleSignUp} className="plan-buy" style={!premiumPriceLabel ? {visibility: "hidden"} : {}}>
                                    Sign up
                                </button>
                            )}
                            <div className="features">
                                <div>
                                    <p>+ 7 Themes</p>
                                </div>
                                <div>
                                    <img src={PersonalContent} alt="Custom content"/>
                                </div>
                                <div>
                                    <p className="fresco-label">Frescoes</p>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <Loader />
                )}
                {isLoaded ? (
                    <p className="pricing-agreement">By subscribing, you agree to the <Link to="/terms">Terms and Conditions</Link> and the <Link to="/refund">Refund Policy</Link>.</p>
                ) : (
                    <></>
                )}
                <div className="FAQ-section" id="FAQs">
                    <div className="title">
                        <h2>FAQs</h2>
                    </div>
                    <div className="questions">
                        <div className="section">
                            <input type="checkbox" id="arrow-1" checked={openFaq === "arrow-1"} onChange={() => toggleFaq("arrow-1")}/>
                            <div className="question">
                                <label htmlFor="arrow-1">
                                    <p>What is Basic, and what is Premium?</p>
                                    <img src={SectionArrow} alt="Arrow"/>
                                </label>
                            </div>
                            <div className="answer">
                                <div>
                                <p>Basic is free. You can read and listen, including offline, with an audio Bible in 33 languages. There are no ads, and Basic includes two reading themes. Premium adds seven reading themes, the frescoes, and a personalized verse and prayer each day.</p>
                                </div>
                            </div>
                        </div>
                        <div className="section">
                            <input type="checkbox" id="arrow-2" checked={openFaq === "arrow-2"} onChange={() => toggleFaq("arrow-2")}/>
                            <div className="question">
                                <label htmlFor="arrow-2">
                                    <p>Do I need an account?</p>
                                    <img src={SectionArrow} alt="Arrow"/>
                                </label>
                            </div>
                            <div className="answer">
                                <div>
                                <p>No. Anyone can read and listen to the Bible without an account. An account keeps your notes, highlights, bookmarks, and prayers in sync across your devices, and you need one for Premium.</p>
                                </div>
                            </div>
                        </div>
                        <div className="section">
                            <input type="checkbox" id="arrow-3" checked={openFaq === "arrow-3"} onChange={() => toggleFaq("arrow-3")}/>
                            <div className="question">
                                <label htmlFor="arrow-3">
                                    <p>Does Premium work on the website and in the apps?</p>
                                    <img src={SectionArrow} alt="Arrow"/>
                                </label>
                            </div>
                            <div className="answer">
                                <div>
                                <p>Yes. Premium belongs to your account, so it works on the website and in the iOS and Android apps when you sign in with the same account. Subscribe in one place only. While an App Store or Google Play subscription is active, the website does not offer a second checkout.</p>
                                </div>
                            </div>
                        </div>
                        <div className="section">
                            <input type="checkbox" id="arrow-4" checked={openFaq === "arrow-4"} onChange={() => toggleFaq("arrow-4")}/>
                            <div className="question">
                                <label htmlFor="arrow-4">
                                    <p>How is the daily verse and prayer created?</p>
                                    <img src={SectionArrow} alt="Arrow"/>
                                </label>
                            </div>
                            <div className="answer">
                                <div>
                                <p>Premium gives you a verse and a prayer each day based on the topics you choose in the app. They are generated automatically from those topics and the language you read in. Your name, email, notes, and prayers are not used.<br /><br />The details are in the <Link to="/privacy">Privacy Policy</Link>.</p>
                                </div>
                            </div>
                        </div>
                        <div className="section">
                            <input type="checkbox" id="arrow-5" checked={openFaq === "arrow-5"} onChange={() => toggleFaq("arrow-5")}/>
                            <div className="question">
                                <label htmlFor="arrow-5">
                                    <p>Do you have a free trial?</p>
                                    <img src={SectionArrow} alt="Arrow"/>
                                </label>
                            </div>
                            <div className="answer">
                                <div>
                                <p>A new subscriber gets one 7-day free trial of the yearly Premium plan. The monthly plan has no trial. When the 7 days end, the yearly subscription starts and the payment method is charged, unless you cancel before the trial ends. On the website, cancel at least 30 minutes before the trial ends, because Paddle does not accept changes in the last 30 minutes. On iPhone, cancel at least 24 hours before the trial ends.</p>
                                </div>
                            </div>
                        </div>
                        <div className="section">
                            <input type="checkbox" id="arrow-6" checked={openFaq === "arrow-6"} onChange={() => toggleFaq("arrow-6")}/>
                            <div className="question">
                                <label htmlFor="arrow-6">
                                    <p>How do I change my subscription plan?</p>
                                    <img src={SectionArrow} alt="Arrow"/>
                                </label>
                            </div>
                            <div className="answer">
                                <div>
                                <p>On the website, switch between the monthly and yearly Premium plan on this page. The change takes effect right away, and the price difference is charged or credited immediately. Switching is not available during the free trial, while a cancellation is scheduled, after a failed payment, while the subscription is paused, or in the last 30 minutes before a renewal. On iPhone, change the plan in your Apple ID subscription settings. On Android, change it in Google Play subscriptions.</p>
                                </div>
                            </div>
                        </div>
                        <div className="section">
                            <input type="checkbox" id="arrow-7" checked={openFaq === "arrow-7"} onChange={() => toggleFaq("arrow-7")}/>
                            <div className="question">
                                <label htmlFor="arrow-7">
                                    <p>How do I cancel my subscription?</p>
                                    <img src={SectionArrow} alt="Arrow"/>
                                </label>
                            </div>
                            <div className="answer">
                                <div>
                                <p>You can cancel at any time. On the website, use the Cancel button on the billing page. That subscription is billed by Paddle. Until the period ends, you can undo the cancellation with Don’t cancel on the same page. Paddle does not accept a cancellation or any other change in the last 30 minutes before a renewal or before the trial ends, so cancel earlier than that. On iPhone, cancel in your Apple ID subscription settings. On Android, cancel in Google Play subscriptions. Deleting the app does not cancel an App Store or Google Play subscription.<br /><br />You keep Premium until the end of the period you have already paid for, or until the trial ends if you cancel during the trial.</p>
                                </div>
                            </div>
                        </div>
                        <div className="section">
                            <input type="checkbox" id="arrow-8" checked={openFaq === "arrow-8"} onChange={() => toggleFaq("arrow-8")}/>
                            <div className="question">
                                <label htmlFor="arrow-8">
                                    <p>How do I get a refund?</p>
                                    <img src={SectionArrow} alt="Arrow"/>
                                </label>
                            </div>
                            <div className="answer">
                                <div>
                                <p>If you would like your money back, the store that charged you is the one that can approve it. On the website, refunds follow the <a href="https://www.paddle.com/legal/refund-policy">Paddle refund policy</a>. Ask for one at <a href="https://paddle.net">paddle.net</a>. If you are a consumer in the European Union or the United Kingdom, you may also have a 14-day right to withdraw. On iPhone, ask <a href="https://reportaproblem.apple.com">Apple</a>. On Android, ask <a href="https://support.google.com/googleplay/answer/15574897">Google Play</a>. Cancelling stops the next charge, but it does not return money you have already paid.<br /><br />The details are in the <Link to="/refund">Refund Policy</Link>.</p>
                                </div>
                            </div>
                        </div>
                        <div className="section">
                            <input type="checkbox" id="arrow-9" checked={openFaq === "arrow-9"} onChange={() => toggleFaq("arrow-9")}/>
                            <div className="question">
                                <label htmlFor="arrow-9">
                                    <p>What happens if I delete my account?</p>
                                    <img src={SectionArrow} alt="Arrow"/>
                                </label>
                            </div>
                            <div className="answer">
                                <div>
                                <p>On the website, deleting your account cancels the Paddle subscription immediately and deletes the account and the information connected with it. In the iOS or Android app, an open Apple or Google Play subscription is shown before the account is deleted. You can continue. The account and the information connected with it are then deleted. That store subscription is not cancelled. Cancel it in your Apple ID or Google Play settings, or the store can keep charging you.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="faq-contact">
                        <p>Can’t find your question?</p>
                        <Link to="/contact"><button type="button" className="contact-button">Contact us</button></Link>
                    </div>
                </div>
                <Footer />
            </div>
        </> 
    )
}

export default Pricing

