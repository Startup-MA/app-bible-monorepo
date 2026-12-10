const fs = require("fs")
const path = require("path")

const wellKnownDir = path.join(__dirname, "..", "build", ".well-known")
const appleTeamId = "5THW7KAQHF"

const sites = {
    development: {
        bundleId: "com.scripture.reader.develop",
        androidPackage: "com.scripture.reader.develop",
        androidFingerprints: [
            "17:C0:A0:BC:BC:81:C2:F0:8F:56:98:3F:A8:DB:D3:0B:27:09:F1:B6:4E:81:34:10:0A:F7:38:68:D5:D8:93:2E"
        ]
    },
    stage: {
        bundleId: "com.scripture.reader.stage",
        androidPackage: "com.scripture.reader.stage",
        androidFingerprints: [
            // Google Play app signing key
            "68:7B:11:40:68:7C:51:51:6B:1F:93:EB:E2:03:48:BB:2E:BA:34:33:13:C1:5B:42:9F:A5:40:98:65:A8:6B:BA",
            // Upload key, used by Firebase App Distribution builds
            "47:0F:8C:D7:C2:F1:11:C1:77:FD:45:02:33:0F:C5:00:45:BE:78:4C:95:95:78:9A:82:66:ED:66:CC:96:72:D6"
        ]
    },
    production: {
        bundleId: "com.scripture.reader",
        androidPackage: "com.scripture.reader",
        // Empty until the production app exists in Play Console. No assetlinks.json is published while empty.
        androidFingerprints: []
    }
}

const site = sites[process.env.REACT_APP_NODE_ENV]

fs.rmSync(wellKnownDir, { recursive: true, force: true })

if (!site) {
    console.warn(`No .well-known files for REACT_APP_NODE_ENV=${process.env.REACT_APP_NODE_ENV}`)
    process.exit(0)
}

fs.mkdirSync(wellKnownDir, { recursive: true })

fs.writeFileSync(
    path.join(wellKnownDir, "apple-app-site-association"),
    JSON.stringify({
        webcredentials: {
            apps: [`${appleTeamId}.${site.bundleId}`]
        }
    }, null, 2) + "\n"
)

if (site.androidFingerprints.length) {
    fs.writeFileSync(
        path.join(wellKnownDir, "assetlinks.json"),
        JSON.stringify([{
            relation: ["delegate_permission/common.get_login_creds"],
            target: {
                namespace: "android_app",
                package_name: site.androidPackage,
                sha256_cert_fingerprints: site.androidFingerprints
            }
        }], null, 2) + "\n"
    )
}
