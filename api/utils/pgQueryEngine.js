import pool_r from "../connections/pg-r.js"
import pool_rw from "../connections/pg-rw.js"

import { logger } from "../utils/logger.js"

const withRetry = async (operation, label, maxRetries) => {
	let attempts = 0

	while (true) {
		try {
			return await operation()
		} catch (err) {
			attempts++

			if (isRetryableError(err) && attempts < maxRetries) {
				const waitTime = Math.pow(2, attempts) * 50

				logger.warn(`Database error (Attempt ${attempts}/${maxRetries}). Retrying ${label} in ${waitTime}ms... Error: ${err.message}`)

				await new Promise(res => setTimeout(res, waitTime))
			} else {
				throw err
			}
		}
	}
}

const runTransactionOnClient = async (client, callback) => {
	let releaseError

	try {
		await client.query("BEGIN")

		const result = await callback(client)

		await client.query("COMMIT")

		return result
	} catch (err) {
		if (isRetryableError(err)) {
			releaseError = err
		}

		try {
			await client.query("ROLLBACK")
		} catch (rollbackError) {
			releaseError = rollbackError
			logger.error("Database Transaction rollback failed.")
		}

		throw err
	} finally {
		client.release(releaseError)
	}
}

const queryWithRetry = async (pool, text, params, maxRetries=3) => {
	try {
		if (pool === "r") {
			return await withRetry(() => pool_r.query(text, params), "query", maxRetries)
		}

		const client = await withRetry(() => pool_rw.connect(), "connection", maxRetries)

		try {
			const res = await client.query(text, params)

			client.release()

			return res
		} catch (err) {
			client.release(isRetryableError(err) ? err : undefined)

			throw err
		}
	} catch (err) {
		logger.error("Database query failed permanently.")
		throw err
	}
}

const queryTransactionWithRetry = async (pool, callback, maxRetries=3) => {
	try {
		if (pool === "r") {
			return await withRetry(async () => {
				const client = await pool_r.connect()

				return runTransactionOnClient(client, callback)
			}, "transaction", maxRetries)
		}

		const client = await withRetry(() => pool_rw.connect(), "connection", maxRetries)

		return await runTransactionOnClient(client, callback)
	} catch (err) {
		logger.error("Database Transaction Query failed permanently.")
		throw err
	}
}


function isRetryableError(err) {
  // --- 1. NETWORK / OS ERRORS ---
    // These happen when the TCP link is severed or silent.
    const networkErrors = [
        "ECONNRESET", // Peer (Pod) reset connection
        "ETIMEDOUT",  // Network packet lost (silent drop)
        "EPIPE",      // Writing to a closed socket
        "EHOSTUNREACH" // Minikube/K8s networking issue
    ]
    if (networkErrors.includes(err.code)) return true

    // --- 2. PGBOUNCER / POSTGRES ERRORS (SQLSTATE) ---
    // Postgres uses 5-char codes. We check the prefix or specific codes.
    if (err.code) {
        // 57Pxx = Admin Shutdown / Crash (e.g., Pod restart)
        if (err.code.startsWith("57P")) return true
        
        // 08xxx = Connection Exceptions
        // 08000, 08003, 08006 = Connection failures
        // 08P01 = Protocol violation (Often sent by PgBouncer on limits)
        if (err.code.startsWith("08")) return true
        
        // 53300 = Too many connections (PgBouncer max_client_conn reached)
        // We RETRY this because maybe a slot will free up in 100ms.
        if (err.code === "53300") return true
    }

    // --- 3. GENERIC TEXT MATCHING ---
    // Sometimes (like with timeouts), the library doesn't set 'err.code'.
    const message = err.message || ""
    
    // Catch pool.query() timeout (client-side limit)
    if (message.includes("timeout exceeded when trying to connect")) return true
    
    // Catch PgBouncer "query_wait_timeout" (server-side queue limit)
    if (message.includes("query_wait_timeout")) return true
    
    // Catch "Connection terminated" (The Zombie Connection)
    if (message.includes("Connection terminated")) return true

    // --- 4. DO NOT RETRY ---
    // Syntax errors, Missing columns, Auth failures (password wrong), etc.
    return false
}

export default {
	query: queryWithRetry,
	queryTransaction: queryTransactionWithRetry
}