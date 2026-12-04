import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter, Routes, Route  } from "react-router"

import ResetPage from "./pages/ResetPage.js"
import Pricing from "./pages/Pricing.js"
import Contact from "./pages/Contact.js"
import Privacy from "./pages/Privacy.js"
import Terms from "./pages/Terms.js"
import Refund from "./pages/Refund.js"
import DeleteAccount from "./pages/DeleteAccount.js"
import Profile from "./pages/Profile.js"
import Billing from "./pages/Billing.js"
import Tickets from "./pages/Tickets.js"
import NotFound from "./pages/NotFound.js"
import VerifyEmailPage from "./pages/VerifyEmailPage.js"
import AppleEmailUnavailable from "./pages/AppleEmailUnavailable.js"
import Versions from "./pages/Versions.js"

import App from "./App"
import AuthAnalytics from "./components/AuthAnalytics.js"
import RetainCustomer from "./components/RetainCustomer.js"

import "./styles/General.css"

const rootElement = document.getElementById("root")
const root = createRoot(rootElement)

root.render(
    <StrictMode>
            <BrowserRouter>
                <AuthAnalytics />
                <RetainCustomer />
                <Routes>
                    <Route path="*" element={<NotFound />} />
                    <Route path="/" element={<App />}/>
                    <Route path="/version" element={<Versions />}/>
                    <Route path="/tickets" element={<Tickets />}/>
                    <Route path="/dashboard/profile" element={<Profile />}/>
                    <Route path="/dashboard/billing" element={<Billing />}/>
                    <Route path="/pricing" element={<Pricing/>}/>
                    <Route path="/contact" element={<Contact/>}/>
                    <Route path="/privacy" element={<Privacy/>}/>
                    <Route path="/privacy.html" element={<Privacy/>}/>
                    <Route path="/terms" element={<Terms/>}/>
                    <Route path="/terms.html" element={<Terms/>}/>
                    <Route path="/refund" element={<Refund/>}/>
                    <Route path="/refund.html" element={<Refund/>}/>
                    <Route path="/delete-account" element={<DeleteAccount/>}/>
                    <Route path="/delete-account.html" element={<DeleteAccount/>}/>
                    <Route path="/verifyEmail/:uuid" element={<VerifyEmailPage/>}/>
                    <Route path="/apple-email-unavailable" element={<AppleEmailUnavailable/>}/>
                    <Route path="/reset/:uuid" element={<ResetPage/>}/>
                </Routes>                
            </BrowserRouter>
    </StrictMode>
)