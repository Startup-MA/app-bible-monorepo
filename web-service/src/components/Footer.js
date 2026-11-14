import { Link, useLocation } from "react-router"

import Logo from "../assets/Logo.svg"

import "../styles/Footer.css"

function Footer() {
    const { pathname } = useLocation()
    const showPolicies = !["/terms", "/terms.html", "/privacy", "/privacy.html", "/refund", "/refund.html"].includes(pathname)

    return (
        <>
            <footer className="footer">
                <img src={Logo} alt="The Bible" loading="lazy" decoding="async"/>
                {showPolicies && (
                    <nav className="policy-links">
                        <Link to="/terms">Terms and Conditions</Link>
                        <span className="footer-divider" aria-hidden="true"></span>
                        <Link to="/privacy">Privacy Policy</Link>
                        <span className="footer-divider" aria-hidden="true"></span>
                        <Link to="/refund">Refund Policy</Link>
                    </nav>
                )}
            </footer>
        </>
    )
}

export default Footer