import { useEffect } from "react"

export const SITE_ORIGIN = "https://app-bible.com"

const SITE_NAME = "The Bible"
const OG_IMAGE = `${SITE_ORIGIN}/og-home.jpg`
const OG_IMAGE_ALT = "The Bible — Free Bible app"

export const homeSeo = {
    title: "The Bible — Free Offline Bible App with Audio, No Ads",
    description: "Read and listen to the Bible for free, even offline. No ads, an audio Bible, 33 languages, and scripture paired with art from Raphael to Rembrandt.",
    path: "/",
    image: OG_IMAGE,
    imageAlt: OG_IMAGE_ALT
}

export const pricingSeo = {
    title: "Pricing: Free Bible App and Premium Plan | The Bible",
    description: "The Bible is free to read and listen to in 33 languages. Premium adds frescoes and 7 extra themes, with a 7-day free trial on the yearly plan.",
    path: "/pricing",
    image: `${SITE_ORIGIN}/og-pricing.jpg`,
    imageAlt: "The Bible — Pricing"
}

export const contactSeo = {
    title: "Contact The Bible App Team",
    description: "Contact us for help with the Bible app, your account, or your subscription. Reach us at support@app-bible.com or send a message here.",
    path: "/contact",
    image: `${SITE_ORIGIN}/og-contact.jpg`,
    imageAlt: "The Bible — Contact us"
}

export const privacySeo = {
    title: "Privacy Policy | The Bible",
    description: "How The Bible collects, uses, and shares personal information on the website and in the apps.",
    path: "/privacy",
    image: `${SITE_ORIGIN}/og-privacy.jpg`,
    imageAlt: "The Bible — Privacy Policy"
}

export const termsSeo = {
    title: "Terms and Conditions | The Bible",
    description: "The terms for using The Bible on the website and Bible on iOS and Android, including subscriptions and refunds.",
    path: "/terms",
    image: `${SITE_ORIGIN}/og-terms.jpg`,
    imageAlt: "The Bible — Terms and Conditions"
}

export const deleteAccountSeo = {
    title: "Delete your Bible account | The Bible",
    description: "How to delete a Bible account on the website or in the app, what is removed, and what is kept.",
    path: "/delete-account",
    image: `${SITE_ORIGIN}/og-delete-account.jpg`,
    imageAlt: "The Bible — Delete your account"
}

export const refundSeo = {
    title: "Refund Policy | The Bible",
    description: "How do I get a refund for Premium on The Bible website, iOS or Android?",
    path: "/refund",
    image: `${SITE_ORIGIN}/og-refund.jpg`,
    imageAlt: "The Bible — Refund Policy"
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

function Seo({ title, description, path, image = OG_IMAGE, imageAlt = OG_IMAGE_ALT, index = true }) {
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
        upsertMeta("property", "og:image", image)
        upsertMeta("property", "og:image:width", "1200")
        upsertMeta("property", "og:image:height", "630")
        upsertMeta("property", "og:image:alt", imageAlt)
        upsertMeta("name", "twitter:card", "summary_large_image")
        upsertMeta("name", "twitter:title", title)
        upsertMeta("name", "twitter:description", description)
        upsertMeta("name", "twitter:image", image)
        upsertMeta("name", "twitter:image:alt", imageAlt)
        upsertJsonLd(listed && path === "/" ? homeStructuredData : null)
    }, [title, description, path, image, imageAlt, index])

    return null
}

export default Seo
