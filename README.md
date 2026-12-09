# The Bible

The Bible is a reading product for the web and for the iOS and Android apps. The public site is [https://app-bible.com](https://app-bible.com). The API is [https://api.app-bible.com](https://api.app-bible.com). Support mail goes to support@app-bible.com.

People create an account, read, and keep bookmarks, notes, highlights, prayers, and reading history on that account. A Premium subscription is sold on the website and in the mobile stores. The website takes payment through Paddle, which is the merchant of record. The iOS app uses the App Store. The Android app uses Google Play.

## Environments

| Environment | Site | API | Where it runs |
| --- | --- | --- | --- |
| Production | https://app-bible.com | https://api.app-bible.com | DigitalOcean Kubernetes, branch `master` |
| Stage | https://stage.app-bible.com | https://stage-api.app-bible.com | DigitalOcean Kubernetes, branch `stage` |
| Dev | the droplet site | the droplet API | one droplet, Docker Compose, branch `dev` |

Stage and production package names for the stores are separate. Stage billing is sandbox: Google Play license testing and the App Store sandbox. Production billing is live.

## Repository

| Path | Role |
| --- | --- |
| `web-service` | React site. Account, pricing, billing, legal pages, and contact. |
| `api` | Express API. Accounts, reading data, subscriptions, and store webhooks. |
| `consumers/soldier-consumer` | Reads the task stream and writes to Postgres. |
| `consumers/mailer` | Reads the email stream and sends mail through Resend. |
| `k8s` | Stage and production manifests: API, consumers, Redis, Postgres, tunnel, observability. |
| `.github/workflows` | Deploy and destroy pipelines for dev, stage, and production. |

`consumers/emperor-consumer` is an older worker kept in the tree. The cluster runs the soldier and the mailer.

## Architecture

A request from the website or an app reaches the API through a Cloudflare Tunnel. The API checks the session or the mobile access token, then either answers from Postgres and Redis or publishes work onto a Redis stream. The soldier applies database changes. The mailer sends mail. The website never talks to Postgres.

```
website / iOS / Android
        |
        v
Cloudflare Tunnel
        |
        v
API  ---- Redis task stream ----> soldier ----> Postgres
 |  \
 |   \-- Redis email stream ----> mailer ----> Resend
 |
 +---- Redis cache (website sessions, rate limits)
 |
 +---- Paddle, Google Play, App Store, Google sign-in, Apple sign-in
```

On the droplet, the same processes run as Compose services: `api`, `web-service`, `soldier-consumer`, `mailer`, Postgres, and three Redis containers (tasks, email, cache).

On Kubernetes the namespace is `app-bible-backend`.

- The API deployment is behind a Horizontal Pod Autoscaler. It scales from 2 to 5 pods when average CPU passes 70 percent. Readiness is `GET /liveness/ready`. Liveness is `GET /liveness/health`.
- Soldiers and mailers are StatefulSets.
- Redis is split into three servers. The task broker persists its data. The cache holds website sessions and rate-limit counters and does not persist them.
- Postgres is a CloudNativePG cluster named `bible-pg-cluster`: database `bible_db`, three instances, 10Gi block storage, and backups to DigitalOcean Spaces kept for 30 days. The API uses the read-write and read-only poolers.
- Logs and metrics go to the `observability` namespace (Prometheus, Grafana, Loki, Thanos), with log storage in Spaces.

## Website

The site is a React single-page app served by nginx. Public pages cover the home page, pricing, Bible versions, contact, privacy, terms, refunds, and account deletion. Signed-in pages cover profile and billing. Static HTML copies of the legal pages are written at build time for crawlers, each with its own Open Graph image.

Sign-in on the site uses an HTTP-only cookie named `sessionId`. The cookie lasts 30 days outside local development. One browser session is kept per account. A new browser login replaces the previous one.

## API

The API is Node.js and Express. Routes are grouped like this:

- `/api/auth` registers, signs in, verifies email codes, signs in with Google or Apple, refreshes a mobile access token, and logs out.
- `/api/pass` sends and accepts password resets.
- `/api/user` stores profile, topics, daily verse and prayer, and syncs bookmarks, notes, highlights, prayers, and reading history.
- `/api/customer` reads and changes the subscription, and records an App Store or Google Play purchase.
- `/api/sys` serves app version, Bible text versions, languages, and support tickets.
- `/api/authMe` and `/api/profile` return the signed-in account.
- `/api/webhooks/paddle`, `/api/webhooks/google`, and `/api/webhooks/apple` receive store notifications.
- `/api/docs` is the admin-only API description.
- `/liveness/health` and `/liveness/ready` are the probes.

Most writes are published to the task stream and applied by the soldier, so the request can return before the row is durable. Subscription rows from Google Play and the App Store follow that path.

Rate limits sit in Redis. Public limits are counted by IP. Signed-in limits are counted by user id. Login and verification limits are counted by email. The counters expire with their window.

## Mobile sign-in

The apps do not use the website cookie.

A mobile login returns two values:

- An access token, valid for 24 hours. The app sends it as `Authorization: Bearer` on later requests. The token carries the user id, `device: mobile`, whether the account is an admin, and a session id.
- A refresh token, valid for one year from that login. The API stores only a hash of it, in `mobile_sessions`. The expiry date stays fixed. The refresh token itself is not replaced.

`POST /api/auth/refresh` with that refresh token returns a new access token until the year ends. Every protected request checks the access token signature and checks that its session id still matches the row. Logout, a new mobile login, account deletion, and a password reset delete the row, so the previous phone fails on the next request. One mobile login is kept per account.

The signing secret is `JWT_ACCESS_SECRET`. It is not the Spaces key and not the website session secret.

## Subscriptions

Website checkout and billing management go through Paddle. The API verifies Paddle webhooks and records the subscription.

The App Store path checks the signed transaction against the account UUID created at registration. The app sets that UUID as the StoreKit app account token before purchase. The API stores the customer as `apple:` plus that UUID.

The Google Play path reads the purchase with the Play Developer API and acknowledges it. The app sets the same account UUID as the Play obfuscated external account id. Stage accepts test purchases only. A purchase that Google reports as already being updated is acknowledged again a few times before the request fails. The API stores the customer as `google:` plus the account UUID.

The customer cancels a store subscription in the store. The API can show status and, on the website, the Paddle billing actions.

## Data

Postgres holds accounts, auth provider links, profile and topics, bookmarks, notes, highlights, prayers, reading history, support tickets, Bible text versions, languages, customers, and mobile refresh sessions. Schema changes live in `api/migrations` and run as a Kubernetes job before the new API pods take traffic.

Redis holds the website session, the rate-limit counters, the task stream, and the email stream. A cache restart drops website sessions. Accounts and subscriptions stay in Postgres. A mobile refresh token stays valid across a cache restart because its row is in Postgres.

## Deployment

Pushing `dev` builds the images, pushes them to Docker Hub, and recreates the Compose stack on the droplet.

Pushing `stage` or `master` runs Terraform for the DigitalOcean cluster, builds the images, syncs the website to object storage, and applies the Kubernetes manifests. The API image tag is taken from the merge commit that brought `dev` into that branch. ConfigMaps and Secrets are applied in place. Applying them does not delete the database volume. Pods keep their previous environment until the deployment is restarted.

Destroy workflows delete the stage or production namespaces, including the database volumes, and then destroy the Terraform resources.

Secrets are GitHub environment secrets. They are written into the droplet env files or into the `api-secrets` Kubernetes secret. They are not committed.
