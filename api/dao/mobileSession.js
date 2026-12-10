import pg from "../utils/pgQueryEngine.js"

async function replaceSession(id_user, sid, refresh_token_hash, expires_at) {
    await pg.query(
        "rw",
        `
            INSERT INTO mobile_sessions(id_user, sid, refresh_token_hash, expires_at)
            VALUES($1, $2, $3, $4)
            ON CONFLICT (id_user)
            DO UPDATE SET
            sid = EXCLUDED.sid,
            refresh_token_hash = EXCLUDED.refresh_token_hash,
            expires_at = EXCLUDED.expires_at,
            created_at = NOW()
        `,
        [id_user, sid, refresh_token_hash, expires_at]
    )
}

async function findByUserId(id_user) {
    const result = await pg.query(
        "rw",
        `
            SELECT mobile_sessions.id_user, mobile_sessions.sid, mobile_sessions.expires_at, users.is_admin
            FROM mobile_sessions
            JOIN users ON users.id_user = mobile_sessions.id_user
            WHERE mobile_sessions.id_user = $1
        `,
        [id_user]
    )

    return result.rows[0] || null
}

async function findByRefreshHash(refresh_token_hash) {
    const result = await pg.query(
        "rw",
        `
            SELECT mobile_sessions.id_user, mobile_sessions.sid, mobile_sessions.expires_at, users.is_admin
            FROM mobile_sessions
            JOIN users ON users.id_user = mobile_sessions.id_user
            WHERE mobile_sessions.refresh_token_hash = $1
        `,
        [refresh_token_hash]
    )

    return result.rows[0] || null
}

async function deleteByUserId(id_user) {
    await pg.query(
        "rw",
        `
            DELETE FROM mobile_sessions
            WHERE id_user = $1
        `,
        [id_user]
    )
}

export default {
    replaceSession,
    findByUserId,
    findByRefreshHash,
    deleteByUserId
}
