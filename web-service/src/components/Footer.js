import { Link, useLocation } from "react-router"

import Logo from "../assets/Logo.svg"

import "../styles/Footer.css"

function Footer() {
    const { pathname } = useLocation()
    const showPolicies = pathname !== "/terms" && pathname !== "/terms.html" && pathname !== "/privacy" && pathname !== "/privacy.html"

    return (
        <>
            <footer className="footer">
                <img src={Logo} alt="The Bible" loading="lazy" decoding="async"/>
                {showPolicies && (
                    <nav className="policy-links">
                        <Link to="/terms.html">Terms and Conditions</Link>
                        <span className="footer-divider" aria-hidden="true"></span>
                        <Link to="/privacy.html">Privacy Policy</Link>
                    </nav>
                )}
            </footer>
        </>
    )
}

export default Footer