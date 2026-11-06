import pg from "../utils/pgQueryEngine.js"

async function syncUserReadingHistory(readingHistory, id_user) {
    if (readingHistory["created"]) {
        await pg.query(
            `
                INSERT INTO 
                users_reading_history(
                    user_reading_history_json,
                    entity_uuid,
                    id_user,
                    updated_at
                ) VALUES($1, $2, $3, NOW())
                ON CONFLICT (id_user)
                DO UPDATE SET
                user_reading_history_json = EXCLUDED.user_reading_history_json,
                updated_at = EXCLUDED.updated_at
                WHERE users_reading_history.entity_uuid IS DISTINCT FROM EXCLUDED.entity_uuid
                AND users_reading_history.updated_at < EXCLUDED.updated_at
            `,
            [
                readingHistory["created"]["user_reading_history_json"],
                readingHistory["created"]["uuid"],
                id_user,
            ]
        )

        return
    }

    await pg.query(
        `
            UPDATE
            users_reading_history
            SET
            user_reading_history_json = $1,
            updated_at = LEAST($2::timestamptz, NOW())
            WHERE entity_uuid = $3
            AND updated_at < LEAST($2::timestamptz, NOW())
            AND id_user = $4::int
        `,
        [
            readingHistory["updated"]["new_user_reading_history_json"],
            readingHistory["updated"]["updated_at"],
            readingHistory["updated"]["uuid"],
            id_user
        ]
    )
}

export default { 
    syncUserReadingHistory: syncUserReadingHistory
}