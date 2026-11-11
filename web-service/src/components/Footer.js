import Logo from "../assets/Logo.svg"

import "../styles/Footer.css"

function Footer() {
    return (
        <>
            <footer className="footer">
                <img src={Logo} alt="The Bible" loading="lazy" decoding="async"/>
            </footer>
        </>
    )
}

export default Footer