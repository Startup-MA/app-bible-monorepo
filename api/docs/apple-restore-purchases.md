# App Store purchase restoration

The iOS app restores an App Store subscription with the existing purchase call. There is no separate restore endpoint.

`POST /api/customer/apple/purchase`

The request sends the mobile access token as `Authorization: Bearer {accessToken}`. A website session is rejected. The body is the StoreKit transaction id, digits only. The original transaction id is also accepted.

```json
{ "transactionId": "2000000123456789" }
```

Before the user pays, the app sets StoreKit `appAccountToken` to the `uuid` from `GET /api/authMe`. Apple keeps that token on the transaction. The purchase call rejects a transaction with no token, and a token that belongs to another user.

## Where to show it

On the subscription page, show this line whenever that page is on screen:

Already paid? Restore Purchases

Underline **Restore Purchases** and make those words the tap target. One line is enough. Place it with the trial button that stays visible. Do not hide the line because the account has a Google, Paddle, or Apple subscription.

## What the tap does

Read `billing_provider` and `subscription_status` from the signed-in account.

A subscription is in force when `subscription_status` is one of:

- `active`
- `trialing`
- `past_due`
- `paused`
- `pending`

| Account state | What the app does |
|---|---|
| Any provider, and the subscription is in force | Do not call StoreKit and do not send a transaction id. Show “You already have an active subscription.” |
| No `subscription_id`, or `subscription_status` is `null` or `canceled` | Run StoreKit restore. If Apple returns a transaction, send its id to `POST /api/customer/apple/purchase`. |

`canceled` includes a refunded or revoked plan. That plan no longer blocks a restore. A canceled plan whose paid time is still running is stored as `active`, so it stays in force.

If StoreKit finds no transaction, show that no subscription was found. Do not call the server.

## Success

HTTP 200. The message is always `App Store subscription recorded`, including when the stored subscription was already current and nothing was written again.

```json
{
  "status": "success",
  "message": "App Store subscription recorded",
  "data": {
    "subscription_tier": "Premium",
    "subscription_status": "active",
    "billing_provider": "apple",
    "expires_at": "2026-12-26T14:00:00.000Z",
    "product_id": "premium_monthly",
    "interval": "month"
  }
}
```

`subscription_status` in this response is `active`, `past_due`, or `canceled`. `interval` is `month` or `year`. `expires_at` may be `null`.

Update the screen from `data`. Do not show a separate toast that the subscription was already saved. After this response, finish the StoreKit transaction on the device.

## Errors

Show `message` from the error body. Do not finish the StoreKit transaction after an error.

| HTTP | Message | When |
|---|---|---|
| 400 | `Purchase is missing the account token. Set the app account token to the user uuid before buying.` | The transaction has no `appAccountToken`. |
| 400 | `This App Store product is not configured` | The product is not `premium_monthly` or `premium_yearly`. |
| 400 | `App Store transaction was not found` | Apple has no such transaction. |
| 400 | `App Store signature could not be verified` | The signed payload failed verification. |
| 400 | `App Store subscription status was not found` | Apple returned no status for that subscription. |
| 400 | `Sandbox mode only accepts App Store sandbox purchases` | The server is in sandbox mode and the transaction is a production purchase. |
| 400 | `Validation error` | `transactionId` is missing or is not digits. `errors` lists the field. |
| 401 | `Access forbidden` | The access token is missing, invalid, or expired, or the mobile login was ended. Call `POST /api/auth/refresh` and retry once. If the refresh also returns 401, sign in again. |
| 401 | `Only mobile session is allowed` | The request used a website session instead of a mobile access token. |
| 409 | `This purchase is linked to another account` | The account token, or the stored purchase, belongs to another user. |
| 409 | `User already has a subscription` | A Google, Paddle, or different App Store subscription is still in force. |
| 429 | `The maximum number of attempts was reached` | Too many attempts, or the App Store is busy. |
| 500 | `Internal Server Error` | The server failed. |
| 502 | `API Service Error` | Apple could not be reached, or the server App Store credentials are not configured. |

Renewals, billing retry, grace, expiry, and revocation arrive from Apple on their own. The app does not call this endpoint for those events.
