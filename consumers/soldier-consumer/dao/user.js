import pg from "../utils/pgQueryEngine.js"
import { randomUUID, randomInt } from "crypto"
import { logger } from "../utils/logger.js"

const UNIQUE_VIOLATION = "23505"
const CODE_GENERATION_ATTEMPTS = 5

async function updateEmail(email, id_user) {
    try {
        const result = await pg.query(
            `
                UPDATE users
                SET email = $1
                WHERE id_user = $2
                AND NOT EXISTS (
                    SELECT 1
                    FROM users
                    WHERE email = $1
                    AND id_user <> $2
                )
            `,
            [
                email,
                id_user
            ]
        )

        return result.rowCount
    } catch (err) {
        if (err.code === UNIQUE_VIOLATION) {
            return 0
        }

        throw err
    }
}

async function setGoogleSub(google_sub, id_user) {
    await pg.query(
        `
            INSERT INTO
            users_google_auth_info(google_sub, id_user)
            VALUES ($1, $2)
            ON CONFLICT (id_user)
            DO UPDATE SET
            google_sub = EXCLUDED.google_sub
        `,
        [
            google_sub,
            id_user
        ]
    )
}

async function setAppleSub(apple_sub, refresh_token, id_user, platform, delete_ver_code=false, email=null) {
    await pg.queryTransaction(async (client) => {
        await client.query(
            `
                INSERT INTO
                users_apple_auth_info(apple_sub, refresh_token, login_platform, id_user)
                VALUES ($1, $2, $3, $4)
                ON CONFLICT (id_user)
                DO UPDATE SET
                apple_sub = EXCLUDED.apple_sub,
                refresh_token = EXCLUDED.refresh_token,
                login_platform = EXCLUDED.login_platform
            `,
            [
                apple_sub,
                refresh_token,
                platform,
                id_user
            ]
        )

        if (delete_ver_code) {
            await client.query(
                `
                    DELETE FROM
                    hidden_email_verification_codes
                    WHERE email = $1
                `,
                [
                    email
                ]
            )
        }

    })

}

async function skipPersonalInfo(id_user) {
    await pg.query(
        `
            INSERT INTO
            personal_infos (personal_info, id_user, updated_at)
            VALUES (TRUE, $1, to_timestamp(0))
            ON CONFLICT (id_user) DO NOTHING;
        `,
        [
            id_user
        ]
    )
}

async function updateProfile(id_user, updateProfileData) {
    await pg.query(
        `
            INSERT INTO
            personal_infos(name, surname, sex, country, age, personal_info, id_user, updated_at)
            VALUES ($1, $2, $3, $4, $5, TRUE, $6, LEAST($7::timestamptz, NOW()))
            ON CONFLICT(id_user)
            DO UPDATE SET
            name = EXCLUDED.name,
            surname = EXCLUDED.surname,
            sex = EXCLUDED.sex,
            country = EXCLUDED.country,
            age = EXCLUDED.age,
            personal_info = EXCLUDED.personal_info,
            updated_at = EXCLUDED.updated_at
            WHERE personal_infos.updated_at < EXCLUDED.updated_at
        `,
        [
            updateProfileData.name,
            updateProfileData.surname,
            updateProfileData.sex,
            updateProfileData.country,
            updateProfileData.age,
            id_user,
            updateProfileData.occurredAt
        ]
    )
}

async function createOrUpdateUserTopics(id_user, userTopics) {
    await pg.query(
        `
            INSERT INTO
            users_topics(topics, id_user, updated_at)
            VALUES ($1, $2, LEAST($3::timestamptz, NOW()))
            ON CONFLICT(id_user)
            DO UPDATE SET
            topics = EXCLUDED.topics,
            updated_at = EXCLUDED.updated_at
            WHERE users_topics.updated_at < EXCLUDED.updated_at
        `,
        [
            userTopics.topics.join(", "),
            id_user,
            userTopics.updated_at
        ]
    )
}

async function createOrUpdateUserVersePrayer(id_user, userLanguage, generatedContent) {
    const result = await pg.queryTransaction(async (client) => {
        const id_lang = await client.query(
            `
                SELECT id_lang
                FROM languages
                WHERE lang_name = $1
            `,
            [
                userLanguage["language"]
            ]
        )

        await client.query(
            `
                INSERT INTO
                daily_verses(book, chapter, verse, id_user, updated_at)
                VALUES ($1, $2, $3, $4, LEAST($5::timestamptz, NOW()))
                ON CONFLICT(id_user)
                DO UPDATE SET
                book = EXCLUDED.book,
                chapter = EXCLUDED.chapter,
                verse = EXCLUDED.verse,
                updated_at = EXCLUDED.updated_at
                WHERE daily_verses.updated_at < EXCLUDED.updated_at
            `,
            [
                generatedContent["verse"]["book"],
                generatedContent["verse"]["chapter"],
                generatedContent["verse"]["verse"],
                id_user,
                userLanguage.updated_at
            ]
        )

        await client.query(
            `
                INSERT INTO
                daily_prayers(prayer_title, prayer_content, id_user, id_lang, updated_at)
                VALUES ($1, $2, $3, $4, LEAST($5::timestamptz, NOW()))
                ON CONFLICT(id_user)
                DO UPDATE SET
                prayer_title = EXCLUDED.prayer_title,
                prayer_content = EXCLUDED.prayer_content,
                id_lang = EXCLUDED.id_lang,
                updated_at = EXCLUDED.updated_at
                WHERE daily_prayers.updated_at < EXCLUDED.updated_at
            `,
            [
                generatedContent["prayer"]["title"],
                generatedContent["prayer"]["prayer"],
                id_user,
                id_lang["rows"][0]["id_lang"],
                userLanguage.updated_at
            ]
        )
    })
}

async function upsertCode(sql, key) {
    for (let attempt = 1; attempt <= CODE_GENERATION_ATTEMPTS; attempt++) {
        try {
            const result = await pg.query(sql, [String(randomInt(100000, 999999)), key])

            return result["rows"]
        } catch (err) {
            if (err.code === UNIQUE_VIOLATION && attempt < CODE_GENERATION_ATTEMPTS) {
                logger.warn(`Verification code collision, regenerating (attempt ${attempt})`)
                continue
            }

            throw err
        }
    }
}

async function registerNewUser(email, password, auth_provider, entity_uuid) {
    const inserted = await pg.query(
        `
            INSERT INTO
            users(email, password, auth_provider, entity_uuid)
            VALUES($1, $2, $3, $4)
            ON CONFLICT DO NOTHING
            RETURNING id_user
        `,
        [
            email,
            password,
            auth_provider,
            entity_uuid
        ]
    )

    let id_user = inserted["rows"].length ? inserted["rows"][0]["id_user"] : null

    if (!id_user) {
        const existing = await pg.query(
            `
                SELECT
                id_user
                FROM users
                WHERE email = $1
                AND entity_uuid = $2
            `,
            [
                email,
                entity_uuid
            ]
        )

        if (!existing["rows"].length) {
            return []
        }

        id_user = existing["rows"][0]["id_user"]
    }

    const code = await sendNewVerificationCode(id_user)

    return [{
        id: id_user,
        code: code[0]["code"]
    }]
}

async function sendNewVerificationCode(id_user) {
    return upsertCode(
        `
            INSERT INTO
            verification_codes(code, id_user)
            VALUES($1, $2)
            ON CONFLICT (id_user)
            DO UPDATE SET
            code = EXCLUDED.code,
            expires_at = NOW() + INTERVAL '30 minutes'
            RETURNING code
        `,
        id_user
    )
}

async function sendHiddenEmailVerificationCode(email) {
    return upsertCode(
        `
            INSERT INTO
            hidden_email_verification_codes(code, email)
            VALUES($1, $2)
            ON CONFLICT (email)
            DO UPDATE SET
            code = EXCLUDED.code,
            expires_at = NOW() + INTERVAL '30 minutes'
            RETURNING code
        `,
        email
    )
}

async function deleteUserVerificationCode(code, id_user) {
    const result = await pg.queryTransaction(async (client) => {
        const result = await client.query(
            `
                DELETE FROM verification_codes
                WHERE code = $1
                AND id_user = $2
                RETURNING id_user
            `,
            [
                code,
                id_user
            ]
        )

        return result
    })

    return result["rows"]
}

async function createPasswordResetLink(email) {
    const result = await pg.query(
        `
            INSERT INTO
            reset_passwords(uuid, id_user)
            SELECT $1, id_user
            FROM users
            WHERE email = $2
            ON CONFLICT (id_user)
            DO UPDATE SET
            uuid = EXCLUDED.uuid
            RETURNING uuid
        `,
        [
            randomUUID(),
            email
        ]
    )

    return result["rows"].length ? result["rows"][0]["uuid"] : null
}

async function updatePassword(uuid, new_password) {
    return pg.queryTransaction(async (client) => {
        const id = await client.query(
            `
                DELETE FROM reset_passwords
                WHERE uuid = $1
                RETURNING id_user
            `,
            [
                uuid
            ]
        )

        if (!id["rows"].length) {
            return false
        }

        await client.query(
            `
                UPDATE users
                SET password = $1
                WHERE id_user = $2
            `,
            [
                new_password,
                id["rows"][0]["id_user"]
            ]
        )

        return true
    })
}

export default {
    updateEmail: updateEmail,
    setGoogleSub: setGoogleSub,
    setAppleSub: setAppleSub,
    skipPersonalInfo: skipPersonalInfo,
    updateProfile: updateProfile,
    createOrUpdateUserTopics: createOrUpdateUserTopics,
    createOrUpdateUserVersePrayer: createOrUpdateUserVersePrayer,
    registerNewUser: registerNewUser,
    sendNewVerificationCode: sendNewVerificationCode,
    sendHiddenEmailVerificationCode: sendHiddenEmailVerificationCode,
    deleteUserVerificationCode: deleteUserVerificationCode,
    createPasswordResetLink: createPasswordResetLink,
    updatePassword: updatePassword
}