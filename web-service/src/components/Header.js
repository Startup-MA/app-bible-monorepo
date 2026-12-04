import {useState, useEffect } from "react"
import { Link } from "react-router"

import Logo from "../assets/Logo.svg"
import Hamburger from "../assets/Hamburger.svg"
import Close from "../assets/Close.svg"

import { getMenuSession, loadMenuSession } from "../utils/menuSession.js"

import "../styles/Header.css"

function Header({isAdmin, isUserLoggedIn, currentPage, hideElement, setIsSignUp, setIsLogin}) {
    const [isVisible, setIsVisible] = useState(true)
    const [lastScrollY, setLastScrollY] = useState(0)
    const [menuAuth, setMenuAuth] = useState(getMenuSession)

    const handleForm = (event) => {
        if (event.target.innerText === "Sign Up") {
            setIsSignUp(true)
        } else {
            setIsLogin(true)
        }
    }

    const controlHeader = () => {
        if (typeof window !== 'undefined') {
            if (window.scrollY > lastScrollY && window.scrollY > 100) {
                setIsVisible(false)
            } else {
                setIsVisible(true)
            }

            setLastScrollY(window.scrollY)
        }
    }

    useEffect(() => {
        window.addEventListener('scroll', controlHeader)

        return () => {
            window.removeEventListener('scroll', controlHeader)
        }
    }, [lastScrollY])

    useEffect(() => {
        let alive = true

        loadMenuSession().then(session => {
            if (alive && session) setMenuAuth(session)
        })

        return () => {
            alive = false
        }
    }, [])

    const authPending = menuAuth === null && !isUserLoggedIn
    const loggedIn = Boolean(menuAuth?.loggedIn || isUserLoggedIn)
    const admin = Boolean(menuAuth?.isAdmin || isAdmin)

    return (
        <div className={`Header ${isVisible ? "show" : "hide"}`}>
            <input type="checkbox" id="Hamburger" className="Hamburger"/>
            <label htmlFor="Hamburger">
                <img src={Hamburger} alt="Open menu" id="Hamburger"/>
                <img src={Close} alt="Close menu" id="Close"/>
            </label>
            <div>
                <Link to="/" >
                    <img src={Logo} alt="The Bible — home" className="Logo"/>
                </Link>
            </div>
            <nav className="menu" >
                <ul>
                    { admin ? (
                        <>
                            <li>
                                <Link  to="/version" currentpage={currentPage === "version" ? "true" : "false"}>Version</Link>
                            </li>
                            <li>
                                <Link  to={{pathname: "/tickets", search: "?page=1"}} currentpage={currentPage === "tickets" ? "true" : "false"}>Tickets</Link>
                            </li>
                        </>
                    ) : (
                        <></>
                    )}
                    <li >
                        <Link  to="/pricing" currentpage={currentPage === "pricing" ? "true" : "false"}>Pricing</Link>
                    </li >
                    <li >
                        <Link  to="/contact" currentpage={currentPage === "contact" ? "true" : "false"}>Contact</Link>
                    </li>
                    {authPending ? (
                        <li className="menu-auth-pending" aria-hidden="true"></li>
                    ) : !loggedIn ? (
                        <>
                            <li  style={hideElement === "signup" ? {display: "none"} : {}} onClick={handleForm}>
                                <Link  to="#" >Sign Up</Link>
                            </li>
                            <li  style={hideElement === "signin" ? {display: "none"} : {}} onClick={handleForm}>
                                <Link  to="#">Sign In</Link>
                            </li>
                        </>
                    ) : (
                        <>
                            <li >
                                <Link  to="/dashboard/profile" id="Dashboard">Dashboard</Link>
                            </li>
                        </>
                    )}
                </ul>
            </nav>
        </div>
    )
}

export default Header