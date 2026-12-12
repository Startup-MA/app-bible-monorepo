import pg from "../utils/pgQueryEngine.js"

async function syncBookmarks(bookmarks, id_user) {
    const created = {
        books: [],
        chapters: [],
        verses_combinations: [],
        dates: [],
        uuids: [],
        bible_codes: [],
        colors: []
    }

    if (bookmarks["created"]) {
        for (const bookmark of bookmarks["created"]) {
            created.books.push(bookmark.book)
            created.chapters.push(bookmark.chapter)
            created.verses_combinations.push(JSON.stringify(bookmark.verses_combination))
            created.dates.push(bookmark.date)
            created.uuids.push(bookmark.uuid)
            created.bible_codes.push(bookmark.bible_code)
            created.colors.push(bookmark.color)
        }
    }
    
    await pg.queryTransaction(async (client) => {
        if (bookmarks["created"]) {
            await client.query(
                `
                    INSERT INTO 
                    bookmarks(
                        book,
                        chapter,
                        verses_combination,
                        date,
                        entity_uuid,
                        id_user,
                        bible_code,
                        color
                    ) SELECT * FROM UNNEST(
                        $1::varchar[],
                        $2::int[],
                        $3::jsonb[],
                        $4::date[],
                        $5::uuid[],
                        $6::int[],
                        $7::varchar[],
                        $8::varchar[]
                    ) AS temp(book, chapter, verses_combination, date, uuid, id_user, bible_code, color)
                    WHERE EXISTS (
                        SELECT 1 FROM bible_text_versions
                        WHERE bible_text_versions.bible_code = temp.bible_code 
                    )
                    ON CONFLICT (entity_uuid) DO NOTHING
                `,
                [
                    created.books,
                    created.chapters,
                    created.verses_combinations,
                    created.dates,
                    created.uuids,
                    Array(created.uuids.length).fill(id_user),
                    created.bible_codes,
                    created.colors
                ]
            )
        }

        if (bookmarks["deleted"]) {
            await client.query(
                `
                    DELETE FROM bookmarks
                    WHERE entity_uuid = ANY($1::uuid[])
                    AND id_user = $2
                `,
                [
                    bookmarks["deleted"],
                    id_user
                ]
            )
        }
    })
}

export default { 
    syncBookmarks: syncBookmarks
}