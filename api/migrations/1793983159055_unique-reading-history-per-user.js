/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
    pgm.sql(`
        DELETE FROM users_reading_history
        WHERE id_user_reading_history IN (
            SELECT id_user_reading_history
            FROM (
                SELECT
                id_user_reading_history,
                ROW_NUMBER() OVER (
                    PARTITION BY id_user
                    ORDER BY updated_at DESC NULLS LAST, id_user_reading_history DESC
                ) AS row_number
                FROM users_reading_history
                WHERE id_user IS NOT NULL
            ) ranked
            WHERE ranked.row_number > 1
        );

        ALTER TABLE users_reading_history
            ADD CONSTRAINT users_reading_history_id_user_key UNIQUE (id_user);

        DROP INDEX IF EXISTS idx_users_reading_history_id_user;
    `)
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
    pgm.sql(`
        CREATE INDEX IF NOT EXISTS idx_users_reading_history_id_user ON users_reading_history(id_user);

        ALTER TABLE users_reading_history
            DROP CONSTRAINT IF EXISTS users_reading_history_id_user_key;
    `)
};
