# Mobile sign-in and tokens

This guide is for the iOS and Android apps. The website keeps using its session cookie, which lasts 2 hours from sign-in, and is not covered here.

The app signs in once and receives two tokens. It sends the access token on every protected request. When the access token expires, the app asks for a new one with the refresh token. The user stays signed in for one year without typing anything again, unless the login is ended earlier.

## The two tokens

| | Access token | Refresh token |
|---|---|---|
| What it is | A signed JWT | A random opaque string |
| Lifetime | 24 hours | One year from sign-in |
| Extended by refresh | A new one is issued | No. Its expiry never moves, and it is never replaced |
| Sent on | Every protected request, as `Authorization: Bearer {accessToken}` | Only `POST /api/auth/refresh` and `POST /api/auth/logout`, in the JSON body |
| Store in | Memory, or the same secure storage | iOS Keychain or Android Keystore (EncryptedSharedPreferences). Never in plain storage, logs, or analytics |

Do not decode the access token to make decisions. Use the expiry dates the server returns.

The app does not send or keep cookies. A mobile sign-in never sets one.

## Big picture

```mermaid
sequenceDiagram
    autonumber
    participant App
    participant API

    App->>API: Sign in (Google, Apple, or email code) with device "mobile"
    API-->>App: accessToken, refreshToken, accessTokenExpiresAt, refreshTokenExpiresAt
    Note over App: Save refreshToken in Keychain / Keystore

    loop Every protected call during 24 hours
        App->>API: Request + Authorization: Bearer accessToken
        API-->>App: 200 data
    end

    Note over App: A few minutes before accessTokenExpiresAt
    App->>API: POST /api/auth/refresh { refreshToken }
    API-->>App: new accessToken, new accessTokenExpiresAt, same refreshTokenExpiresAt

    Note over App,API: Repeats daily until refreshTokenExpiresAt (one year), logout, or a new sign-in elsewhere
```

## Signing in

Every sign-in route below returns the same token block when `device` is `mobile`:

```json
{
  "status": "success",
  "message": "Logged in successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "Vb3n2k9sQ1xY7pLr0aWmE5tUcHfZ8dGjKoNiR4yBqTs",
    "accessTokenExpiresAt": "2026-12-11T13:00:00.000Z",
    "refreshTokenExpiresAt": "2027-12-10T13:00:00.000Z"
  }
}
```

The refresh token is returned only here. Save it immediately. If the app loses it, the user has to sign in again.

`updated_at` in the requests below is the device time of the sign-in in ISO format, for example `2026-12-10T13:00:00.000Z`.

### Google

```mermaid
sequenceDiagram
    autonumber
    participant App
    participant Google
    participant API

    App->>Google: Google Sign-In, request a server auth code with the Web client id
    Google-->>App: serverAuthCode
    App->>API: GET /api/auth/google?code={serverAuthCode}&state={"device":"mobile","updated_at":"..."}
    API->>Google: Exchange the code
    API-->>App: 200 token block
```

- `state` is a URL-encoded JSON string: `{"device":"mobile","updated_at":"2026-12-10T13:00:00.000Z"}`.
- The server auth code must be requested with the **Web** OAuth client id, the same one the website uses. A code issued to the Android or iOS client id fails with `unauthorized_client`.
- If the user cancels, call the same URL with `error` instead of `code`. The response is 200 with message `User cancelled authorization` and no tokens.
- An existing account with the same email is signed in. Otherwise a new account is created.

### Apple on iOS

```mermaid
sequenceDiagram
    autonumber
    participant App
    participant Apple
    participant API

    App->>Apple: Sign in with Apple (native)
    Apple-->>App: authorizationCode, identityToken
    App->>API: POST /api/auth/apple
    alt Email is known
        API-->>App: 200 token block
    else User hid the email and the account is new
        API-->>App: 200 "Email verification required" + data.uuid
        Note over App: Continue with the hidden email steps below
    end
```

```json
{
  "code": "authorizationCode from Apple",
  "id_token": "identityToken from Apple",
  "state": {
    "device": "mobile",
    "platform": "ios",
    "updated_at": "2026-12-10T13:00:00.000Z"
  }
}
```

If the user cancels, send `"error": "user_cancelled_authorize"` with the same `state` and no `code` or `id_token`. The response is 200 with message `User cancelled authorization`.

Any other `error` value gets 400 `Apple authorization failed`, and nobody is signed in. If Sign in with Apple fails on the phone, the app can also show the error without calling the API.

### Apple on Android

Android uses Apple's web sign-in. Apple returns to the API, and the API opens the app.

```mermaid
sequenceDiagram
    autonumber
    participant App
    participant Browser as Browser / Custom Tab
    participant Apple
    participant API

    App->>Browser: Open Apple authorize URL (Services ID, response_mode=form_post, redirect_uri = {API}/api/auth/apple/callback)
    Browser->>Apple: User signs in
    Apple->>API: POST /api/auth/apple/callback (code, id_token, state)
    API-->>Browser: 303 to intent://callback?code=...&id_token=...&state=...
    Browser->>App: App opens with scheme signinwithapple
    App->>API: POST /api/auth/apple with platform "web"
    API-->>App: 200 token block, or "Email verification required" + data.uuid
```

- The body is the same as on iOS, with `"platform": "web"`.
- When the intent carries `error` (`cancelled`, `access_denied`, `invalid_token`, `missing_token`), do not call `/api/auth/apple`. Show the sign-in screen again.

### Apple with a hidden email

The user chose "Hide My Email". The app offers two choices: confirm a real email with a code, or keep the email hidden. The `uuid` from `/api/auth/apple` is valid for 15 minutes and works once. The device type is remembered from that first call, so these steps do not send `device`.

#### Keep the email hidden

```
POST /api/auth/hiddenEmailSkip/{uuid}
```

No body. The response is the token block plus `data.created`. The account email becomes the relay address Apple sent (it ends with `@privaterelay.appleid.com`), and the profile shows that address. If an account with that address already exists, the Apple ID is linked to it. Later Apple sign-ins with the same Apple ID go straight in, without the hidden email steps.

Tell the user that an existing account with a real email is not linked this way. To link one, they confirm that email with a code instead.

#### Confirm a real email

```mermaid
sequenceDiagram
    autonumber
    participant App
    participant API
    participant Mail as User mailbox

    App->>API: POST /api/auth/hiddenEmailVerify/{uuid} { email }
    alt This Apple ID is already linked to an account
        API-->>App: 200 token block
    else Not linked yet
        API->>Mail: 6-digit code
        API-->>App: 200 "Verification code sent"
        App->>API: POST /api/auth/hiddenEmailCodeVerify/{uuid} { email, code }
        API-->>App: 200 token block + data.created
    end
```

- If the email already belongs to an account, including an email and password account, the Apple ID is linked to that account and the user is signed in. The password keeps working. `data.created` is `false`.
- If no account has that email, a new account is created. `data.created` is `true`. The same value is also at the top level as `created`, which the website reads.
- To send the code again: `POST /api/auth/hiddenEmailCodeReset/{uuid}` with `{ email }`.
- 409 `Provided UUID has expired or it's invalid.` means the 15 minutes passed. Start Sign in with Apple again.

### Email and password

```mermaid
sequenceDiagram
    autonumber
    participant App
    participant API
    participant Mail as User mailbox

    alt New account
        App->>API: POST /api/auth/registration { email, password, updated_at }
    else Existing account
        App->>API: POST /api/auth/login { email, password }
    end
    API->>Mail: 6-digit code
    API-->>App: 200 code sent
    App->>API: POST /api/auth/verifyCode { email, password, code, device: "mobile" }
    API-->>App: 200 token block
```

To send the code again: `POST /api/auth/resetCode` with `{ email, password }`.

## Calling protected routes

Send the access token on every protected request:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

The server checks the token signature and expiry, and also checks that this login is still the current one for the account. Logging out, signing in on another phone, resetting the password, or deleting the account stops the token on the very next request, even if its 24 hours have not passed. After a sign-in on another phone the message is `Signed in on another device`. In the other cases it is `Access forbidden`.

Premium checks are unchanged. A route that needs Premium still returns its own 409 when the account has no active subscription.

## Refreshing the access token

```
POST /api/auth/refresh
Content-Type: application/json

{ "refreshToken": "Vb3n2k9sQ1xY7pLr0aWmE5tUcHfZ8dGjKoNiR4yBqTs" }
```

```json
{
  "status": "success",
  "message": "Access token refreshed",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "accessTokenExpiresAt": "2026-12-12T13:00:00.000Z",
    "refreshTokenExpiresAt": "2027-12-10T13:00:00.000Z"
  }
}
```

- No `Authorization` header is needed.
- Keep the same refresh token. The response does not contain a new one.
- Refresh proactively a few minutes before `accessTokenExpiresAt`, and also when the app returns to the foreground with an expired access token.
- Run only one refresh at a time. If several requests fail together, let one refresh finish and retry the others with the new token.
- The limits are 10 refresh calls per minute for one refresh token and 300 per minute per IP, so many phones behind one mobile carrier address are fine. A normal app makes about one a day.
- A 429 from refresh does not mean the user is signed out. Keep both tokens, wait for the `RateLimit-Reset` header, and try again.

## Handling 401

```mermaid
flowchart TD
    A[Protected request returns 401] --> B{message}
    B -->|Access forbidden| C[POST /api/auth/refresh]
    B -->|Signed in on another device| F[Do not refresh. Delete both tokens and show the sign-in screen with that reason]
    B -->|Only mobile session is allowed| X[Bug: the request sent a website cookie instead of the Bearer token. Fix the client]
    C -->|200| D[Save the new access token and retry the request once]
    C -->|401| E[Delete both tokens and show the sign-in screen]
    D -->|401 again| E
```

`Signed in on another device` means the same account signed in on another phone, or again on this phone after a reinstall, and that newer login replaced this one. A refresh cannot help, because the old refresh token was removed.

A 401 from `/api/auth/refresh` always has the message `Access forbidden`. It means one of these:

- the year since sign-in has ended,
- the user logged out,
- the user signed in on another phone,
- the password was reset or the account was deleted.

In every case the user must sign in again. Do not retry refresh in a loop.

## One mobile login per account

An account has at most one mobile login. A new mobile sign-in ends the previous one immediately: the old phone's access token and refresh token both stop working. Its next protected request gets 401 `Signed in on another device`, and its refresh gets 401 `Access forbidden`. The website login is separate and is not affected.

## Logging out

```
POST /api/auth/logout
Content-Type: application/json

{ "refreshToken": "Vb3n2k9sQ1xY7pLr0aWmE5tUcHfZ8dGjKoNiR4yBqTs" }
```

- Send the refresh token. This works even when the access token has already expired, and no `Authorization` header is needed.
- The response is 200 `User successfully logged out`, also for an unknown or already ended token.
- After the response, or if the network fails, delete both tokens on the phone and show the sign-in screen.

Deleting the account (`DELETE /api/user/deleteAccount` with the Bearer token) also ends the mobile login.

## Errors from the token routes

| Route | HTTP | Message | What the app does |
|---|---|---|---|
| Any protected route | 401 | `Access forbidden` | Refresh, then retry once |
| Any protected route | 401 | `Signed in on another device` | Do not refresh. Delete both tokens and show sign-in with that reason |
| Mobile-only route | 401 | `Only mobile session is allowed` | The request sent a website cookie instead of the Bearer token. Fix the client |
| `/api/auth/apple` | 400 | `Apple authorization failed` | Apple sent an error other than a cancel. Show a sign-in error |
| `/api/auth/refresh` | 400 | `Validation error` | `refreshToken` is missing or malformed. Treat as signed out |
| `/api/auth/refresh` | 401 | `Access forbidden` | Delete both tokens and show sign-in |
| `/api/auth/refresh` | 429 | `The maximum number of attempts was reached` | More than 10 calls in a minute with this refresh token. Keep the tokens and wait |
| `/api/auth/refresh`, `/api/auth/logout` | 429 | `Too many requests` | The IP limit was hit. Keep the tokens and wait |
| Sign-in routes, `/api/auth/refresh` | 502 | `API Service Error` | Server configuration problem. Show a generic error |

## Checklist for the app

- Send `device: "mobile"` on every sign-in. For the hidden email steps, the device comes from the first Apple call.
- Save `refreshToken` and `refreshTokenExpiresAt` in the Keychain or Keystore right after sign-in.
- Send `Authorization: Bearer {accessToken}` on every protected request. Do not send cookies.
- Refresh a few minutes before `accessTokenExpiresAt`, one refresh at a time.
- On 401 `Access forbidden`, refresh once and retry once. If refresh fails, sign the user out locally.
- On 401 `Signed in on another device`, do not refresh. Sign the user out locally and say why.
- On 429, keep the tokens and wait. It never means the user is signed out.
- On logout, send `refreshToken` to `/api/auth/logout`, then delete both tokens.
- Before `refreshTokenExpiresAt`, nothing special is needed. After it, the user signs in again.
