import { useEffect } from "react"

export const SITE_ORIGIN = "https://app-bible.com"

const SITE_NAME = "The Bible"
const OG_IMAGE = `${SITE_ORIGIN}/og-image.jpg`
const OG_IMAGE_ALT = "Raphael's Marriage of the Virgin, from the art gallery in The Bible app"

export const homeSeo = {
    title: "The Bible — Free Offline Bible App with Audio, No Ads",
    description: "Read and listen to the Bible for free, even offline. No ads, an audio Bible, 33 languages, and scripture paired with art from Raphael to Rembrandt.",
    path: "/"
}

export const pricingSeo = {
    title: "Pricing: Free Bible App and Premium Plan | The Bible",
    description: "The Bible is free to read and listen to in 33 languages. Premium adds frescoes and 7 extra themes, with a 7-day free trial on the yearly plan.",
    path: "/pricing"
}

export const contactSeo = {
    title: "Contact The Bible App Team",
    description: "Questions about the app or your subscription? Email or message the developers of The Bible. A person reads every request.",
    path: "/contact"
}

export const privacySeo = {
    title: "Privacy Policy | The Bible",
    description: "How The Bible collects, uses, and shares personal information on the website and in the apps.",
    path: "/privacy"
}

export const termsSeo = {
    title: "Terms and Conditions | The Bible",
    description: "The terms for using The Bible on the website and Bible on iOS and Android, including subscriptions and refunds.",
    path: "/terms"
}

const homeStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "Organization",
            "@id": `${SITE_ORIGIN}/#organization`,
            name: SITE_NAME,
            url: `${SITE_ORIGIN}/`,
            logo: `${SITE_ORIGIN}/favicon.svg`
        },
        {
            "@type": "WebSite",
            "@id": `${SITE_ORIGIN}/#website`,
            name: SITE_NAME,
            url: `${SITE_ORIGIN}/`,
            description: homeSeo.description,
            inLanguage: "en",
            publisher: { "@id": `${SITE_ORIGIN}/#organization` }
        }
    ]
}

function upsertMeta(attribute, key, content) {
    const element = document.head.querySelector(`meta[${attribute}="${key}"]`)

    if (!content) {
        element?.remove()
        return
    }

    const meta = element || document.createElement("meta")
    meta.setAttribute(attribute, key)
    meta.setAttribute("content", content)

    if (!element) document.head.appendChild(meta)
}

function upsertCanonical(href) {
    const element = document.head.querySelector('link[rel="canonical"]')

    if (!href) {
        element?.remove()
        return
    }

    const link = element || document.createElement("link")
    link.setAttribute("rel", "canonical")
    link.setAttribute("href", href)

    if (!element) document.head.appendChild(link)
}

function upsertJsonLd(data) {
    const element = document.head.querySelector('script[data-seo="structured-data"]')

    if (!data) {
        element?.remove()
        return
    }

    const script = element || document.createElement("script")
    script.type = "application/ld+json"
    script.setAttribute("data-seo", "structured-data")
    script.textContent = JSON.stringify(data)

    if (!element) document.head.appendChild(script)
}

function Seo({ title, description, path, index = true }) {
    useEffect(() => {
        const listed = index && process.env.REACT_APP_NODE_ENV === "production"
        const url = path ? `${SITE_ORIGIN}${path}` : ""

        document.title = title
        upsertMeta("name", "description", description)
        upsertMeta("name", "robots", listed ? "index, follow, max-image-preview:large" : "noindex, nofollow")
        upsertCanonical(listed ? url : "")
        upsertMeta("property", "og:site_name", SITE_NAME)
        upsertMeta("property", "og:type", "website")
        upsertMeta("property", "og:locale", "en_US")
        upsertMeta("property", "og:title", title)
        upsertMeta("property", "og:description", description)
        upsertMeta("property", "og:url", listed ? url : "")
        upsertMeta("property", "og:image", OG_IMAGE)
        upsertMeta("property", "og:image:width", "1200")
        upsertMeta("property", "og:image:height", "630")
        upsertMeta("property", "og:image:alt", OG_IMAGE_ALT)
        upsertMeta("name", "twitter:card", "summary_large_image")
        upsertMeta("name", "twitter:title", title)
        upsertMeta("name", "twitter:description", description)
        upsertMeta("name", "twitter:image", OG_IMAGE)
        upsertMeta("name", "twitter:image:alt", OG_IMAGE_ALT)
        upsertJsonLd(listed && path === "/" ? homeStructuredData : null)
    }, [title, description, path, index])

    return null
}

export default Seo
