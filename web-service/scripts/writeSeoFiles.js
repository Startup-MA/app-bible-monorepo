const fs = require("fs")
const path = require("path")

const buildDir = path.join(__dirname, "..", "build")
const indexable = process.env.REACT_APP_NODE_ENV === "production"
const origin = "https://app-bible.com"

const robots = indexable
    ? `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`
    : `User-agent: *\nDisallow: /\n`

fs.writeFileSync(path.join(buildDir, "robots.txt"), robots)

if (!indexable) {
    fs.rmSync(path.join(buildDir, "sitemap.xml"), { force: true })
}

if (indexable) {
    const pages = ["/", "/pricing", "/contact", "/privacy", "/terms", "/refund", "/delete-account"]
    const urls = pages.map((page) => `  <url><loc>${origin}${page}</loc></url>`).join("\n")
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
    fs.writeFileSync(path.join(buildDir, "sitemap.xml"), sitemap)
}

const indexPath = path.join(buildDir, "index.html")
const html = fs.readFileSync(indexPath, "utf8")
const robotsContent = indexable ? "index, follow, max-image-preview:large" : "noindex, nofollow"
const robotsTag = /<meta name="robots" content="[^"]*"\s*\/?>/

if (!robotsTag.test(html)) {
    throw new Error("index.html is missing the robots meta tag")
}

robotsTag.lastIndex = 0
const nextHtml = html.replace(
    robotsTag,
    `<meta name="robots" content="${robotsContent}" />`
)

fs.writeFileSync(indexPath, nextHtml)

const legalPages = [
    {
        file: "privacy.html",
        source: path.join(__dirname, "..", "src", "pages", "Privacy.js"),
        title: "Privacy Policy | The Bible",
        description: "How The Bible collects, uses, and shares personal information on the website and in the apps.",
        path: "/privacy.html",
        image: `${origin}/og-privacy.jpg`,
        imageAlt: "The Bible — Privacy Policy",
        requiredText: "Personal Data"
    },
    {
        file: "terms.html",
        source: path.join(__dirname, "..", "src", "pages", "Terms.js"),
        title: "Terms and Conditions | The Bible",
        description: "The terms for using The Bible on the website and Bible on iOS and Android, including subscriptions and refunds.",
        path: "/terms.html",
        image: `${origin}/og-terms.jpg`,
        imageAlt: "The Bible — Terms and Conditions",
        requiredText: "Terms and Conditions"
    },
    {
        file: "refund.html",
        source: path.join(__dirname, "..", "src", "pages", "Refund.js"),
        title: "Refund Policy | The Bible",
        description: "How do I get a refund for Premium on The Bible website, iOS or Android?",
        path: "/refund.html",
        image: `${origin}/og-refund.jpg`,
        imageAlt: "The Bible — Refund Policy",
        requiredText: "Merchant of Record"
    },
    {
        file: "delete-account.html",
        source: path.join(__dirname, "..", "src", "pages", "DeleteAccount.js"),
        title: "Delete your Bible account | The Bible",
        description: "How to delete a Bible account on the website or in the app, what is removed, and what is kept.",
        path: "/delete-account.html",
        image: `${origin}/og-delete-account.jpg`,
        imageAlt: "The Bible — Delete your account",
        requiredText: "Delete your Bible account"
    }
]

function legalArticle(sourcePath) {
    const source = fs.readFileSync(sourcePath, "utf8")
    const start = source.indexOf('<article className="legal-content">')
    const end = source.indexOf("</article>", start)

    if (start === -1 || end === -1) {
        throw new Error(`${sourcePath} is missing the legal article`)
    }

    return source.slice(start, end + "</article>".length)
        .replaceAll("className=", "class=")
        .replace(/<Link to="([^"]+)">/g, '<a href="$1">')
        .replaceAll("</Link>", "</a>")
}

function withTag(html, pattern, replacement, label) {
    if (!pattern.test(html)) {
        throw new Error(`index.html is missing ${label}`)
    }

    pattern.lastIndex = 0
    return html.replace(pattern, replacement)
}

fs.copyFileSync(path.join(__dirname, "..", "src", "assets", "Logo.svg"), path.join(buildDir, "logo.svg"))

const legalHome = `<a class="legal-home" href="/"><img src="/logo.svg" alt="The Bible — home"></a>`
const legalFooter = `<footer class="footer"><img src="/logo.svg" alt="The Bible"></footer>`

for (const page of legalPages) {
    const article = legalArticle(page.source)

    if (article.includes("className=") || article.includes("<Link") || !article.includes(page.requiredText)) {
        throw new Error(`${page.file} was not converted into readable HTML`)
    }

    let pageHtml = nextHtml
    pageHtml = withTag(pageHtml, /<title>[^<]*<\/title>/, `<title>${page.title}</title>`, "the title")
    pageHtml = withTag(
        pageHtml,
        /<meta name="description" content="[^"]*"\s*\/?>/,
        `<meta name="description" content="${page.description}" />`,
        "the description"
    )
    pageHtml = withTag(
        pageHtml,
        /<meta property="og:title" content="[^"]*"\s*\/?>/,
        `<meta property="og:title" content="${page.title}" />`,
        "the Open Graph title"
    )
    pageHtml = withTag(
        pageHtml,
        /<meta property="og:description" content="[^"]*"\s*\/?>/,
        `<meta property="og:description" content="${page.description}" />`,
        "the Open Graph description"
    )
    pageHtml = withTag(
        pageHtml,
        /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
        `<meta name="twitter:title" content="${page.title}" />`,
        "the Twitter title"
    )
    pageHtml = withTag(
        pageHtml,
        /<meta name="twitter:description" content="[^"]*"\s*\/?>/,
        `<meta name="twitter:description" content="${page.description}" />`,
        "the Twitter description"
    )
    pageHtml = withTag(
        pageHtml,
        /<meta property="og:image" content="[^"]*"\s*\/?>/,
        `<meta property="og:image" content="${page.image}" />`,
        "the Open Graph image"
    )
    pageHtml = withTag(
        pageHtml,
        /<meta property="og:image:alt" content="[^"]*"\s*\/?>/,
        `<meta property="og:image:alt" content="${page.imageAlt}" />`,
        "the Open Graph image description"
    )
    pageHtml = withTag(
        pageHtml,
        /<meta name="twitter:image" content="[^"]*"\s*\/?>/,
        `<meta name="twitter:image" content="${page.image}" />`,
        "the Twitter image"
    )
    pageHtml = withTag(
        pageHtml,
        /<meta name="twitter:image:alt" content="[^"]*"\s*\/?>/,
        `<meta name="twitter:image:alt" content="${page.imageAlt}" />`,
        "the Twitter image description"
    )
    pageHtml = pageHtml.replace(
        '<div id="root"></div>',
        `<div id="root">${legalHome}${article}${legalFooter}</div>`
    )

    if (!pageHtml.includes('class="legal-home"') || !pageHtml.includes('class="footer"') || !pageHtml.includes('href="/"')) {
        throw new Error(`${page.file} is missing the logo link or the footer`)
    }

    if (!pageHtml.includes(page.requiredText) || pageHtml.includes('<div id="root"></div>')) {
        throw new Error(`${page.file} does not include the policy text`)
    }

    pageHtml = pageHtml.replace(
        "</head>",
        `    <link rel="canonical" href="${origin}${page.path}" />\n    </head>`
    )

    const appScript = /<script defer(?:="defer")? src="\/static\/js\/[^"]+"><\/script>/g
    if (!appScript.test(pageHtml)) {
        throw new Error(`${page.file} is missing the app script`)
    }
    appScript.lastIndex = 0
    pageHtml = pageHtml.replace(appScript, "")

    if (pageHtml.includes("/static/js/")) {
        throw new Error(`${page.file} still loads the app, which would replace the policy`)
    }

    pageHtml = pageHtml
        .replace(/<script id="Cookiebot"[\s\S]*?<\/script>/, "")
        .replace(/<script>[^<]*CookiebotOnAccept[^<]*<\/script>/, "")
        .replace(/<script[^>]*data-cookieconsent="statistics"[^>]*>[\s\S]*?<\/script>/g, "")
        .replace(/<noscript>[\s\S]*?<\/noscript>/, "")

    if (pageHtml.includes('id="Cookiebot"') || pageHtml.includes("CookiebotOnAccept") || pageHtml.includes("googletagmanager.com/gtag") || pageHtml.includes("gtag(") || pageHtml.includes("<noscript>")) {
        throw new Error(`${page.file} still includes the cookie banner, analytics, or the home-page notice`)
    }

    if (!pageHtml.includes("Google user data") && page.file === "privacy.html") {
        throw new Error("privacy.html is missing the Google user data section")
    }

    fs.writeFileSync(path.join(buildDir, page.file), pageHtml)
}
