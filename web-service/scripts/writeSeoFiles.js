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
    const pages = ["/", "/pricing", "/contact", "/privacy", "/terms"]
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
