export function compareAppVersions(sysVersion, userVersion) {
    const sysParts = sysVersion.split(".").map(Number)
    const userParts = userVersion.split(".").map(Number)

    for (let i = 0; i < 3; i++) {
        const sysPart = sysParts[i] || 0
        const userPart = userParts[i] || 0

        if (sysPart < userPart) return -1
        if (sysPart > userPart) return 1
    }

    return 0
}