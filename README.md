# The Bible

The Bible is a reading product for the web and for the iOS and Android apps. The public site is [https://app-bible.com](https://app-bible.com). The API is [https://api.app-bible.com](https://api.app-bible.com). Support mail goes to support@app-bible.com.

People create an account, read, and keep bookmarks, notes, highlights, prayers, and reading history on that account. A Premium subscription is sold on the website and in the mobile stores. The website takes payment through Paddle, which is the merchant of record. The iOS app uses the App Store. The Android app uses Google Play.

## Environments

| Environment | Site | API | Where it runs |
| --- | --- | --- | --- |
| Production | https://app-bible.com | https://api.app-bible.com | DigitalOcean Kubernetes, branch `master` |
| Stage | https://stage.app-bible.com | https://stage-api.app-bible.com | DigitalOcean Kubernetes, branch `stage` |
| Dev | https://dev.app-bible.com | https://dev-api.app-bible.com | DigitalOcean Droplet, branch `dev` |

## Repository

| Path | Role |
| --- | --- |
| `web-service` | React site. Account, pricing, billing, legal pages, and contact. |
| `api` | Express API. Accounts, reading data, and subscriptions. |
| `consumers/soldier-consumer` | Background worker for saved account and reading data. |
| `consumers/mailer` | Sends account email through Resend. |
| `k8s` | Stage and production deployment manifests. |
| `.github/workflows` | Deploy and destroy pipelines for dev, stage, and production. |

## Architecture

The website and the mobile apps talk to the API. The API reads and writes Postgres, and uses Redis for short-lived data and for work that can finish after the response. The soldier applies queued account and reading changes. The mailer sends email.

```
website / iOS / Android
        |
        v
       API ---- Redis ---- soldier ---- Postgres
        | \
        |  \---- Redis ---- mailer ---- Resend
        |
        +---- Paddle, Google Play, App Store, Google sign-in, Apple sign-in
```

On the droplet, the same processes run together: the site, the API, the soldier, the mailer, Postgres, and Redis.

On Kubernetes, stage and production run the API, the soldier, the mailer, Redis, and Postgres. The API can add pods when CPU rises. Logs and metrics are collected beside the application.

## Website

The site is a React application. Public pages cover the home page, pricing, Bible versions, contact, privacy, terms, refunds, and account deletion. Signed-in pages cover profile and billing.

One browser session is kept per account. A new browser login replaces the previous one.

## API

The API is Node.js and Express. It covers registration and sign-in, the profile, reading data, subscriptions, support tickets, and Bible text versions. A few of the routes:

- `POST /api/auth/registration`, `POST /api/auth/login`, `GET /api/auth/google`, `POST /api/auth/apple`, `POST /api/auth/logout`
- `GET /api/profile`
- `POST /api/user/syncNotes`, `GET /api/user/getUserBookmarks`, `POST /api/user/syncHighlights`
- `GET /api/customer/getSubscription`, `POST /api/customer/apple/purchase`, `POST /api/customer/google/purchase`
- `GET /api/sys/getBibleTextVersions`, `POST /api/sys/createTicket`

The website signs in with a session. The mobile apps sign in with an access token and a refresh token. One mobile login is kept per account.

## Subscriptions

Website checkout and billing go through Paddle. The iOS app sells Premium through the App Store. The Android app sells Premium through Google Play. The API records the subscription and can show its status. A store subscription is cancelled in that store.

## Data

Postgres holds accounts, reading data, subscriptions, Bible text versions, and support tickets. Redis holds short-lived data and the queues for the soldier and the mailer.

## Deployment

Pushing `dev` deploys the droplet. Pushing `stage` or `master` deploys that Kubernetes environment. Secrets stay in the host’s secret store and are not committed.
