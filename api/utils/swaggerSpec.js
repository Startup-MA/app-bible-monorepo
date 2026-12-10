import swaggerJsdoc from "swagger-jsdoc"

const swaggerOptions = {
    definition: {
    openapi: "3.0.0",
    info: {
      title: "The Bible API",
      version: "1.0.0",
      description: "The website signs in with a session cookie that lasts 2 hours from sign-in. The mobile apps sign in with an access token and a refresh token. Send the access token as `Authorization: Bearer {accessToken}`. It lasts 24 hours. When it expires, call `POST /api/auth/refresh` with the refresh token. The refresh token lasts one year from sign-in. It is not extended and not replaced. After that year the user signs in again. One mobile login is kept per account, so a new mobile sign-in ends the previous one. The replaced login then gets 401 `Signed in on another device`.",
    },
    servers: [
      {
        url: process.env.CLUSTER_DOMAIN, // Update this to your local server URL
        description: "Development server",
      },
    ],
    components: {
      securitySchemes: {
        mobileAccessToken: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Mobile apps only. The accessToken returned by a mobile sign-in or by /api/auth/refresh."
        },
        browserSession: {
          type: "apiKey",
          in: "cookie",
          name: "sessionId",
          description: "Website only. Set by a browser sign-in."
        }
      },
      schemas: {
        MobileLoginTokens: {
          type: "object",
          description: "Returned only when device is mobile. Store the refresh token in the iOS Keychain or the Android Keystore. Refresh the access token a few minutes before accessTokenExpiresAt.",
          properties: {
            accessToken: {
              type: "string",
              example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3In0.signature",
              description: "Send as Authorization: Bearer {accessToken}. Valid for 24 hours."
            },
            refreshToken: {
              type: "string",
              example: "Vb3n2k9sQ1xY7pLr0aWmE5tUcHfZ8dGjKoNiR4yBqTs",
              description: "Send to /api/auth/refresh for a new access token, and to /api/auth/logout to end this login. It is returned only at sign-in."
            },
            accessTokenExpiresAt: {
              type: "string",
              format: "date-time",
              example: "2026-12-11T13:00:00.000Z"
            },
            refreshTokenExpiresAt: {
              type: "string",
              format: "date-time",
              example: "2027-12-10T13:00:00.000Z",
              description: "One year after sign-in. Refreshing does not move it."
            }
          }
        },
        RefreshedAccessToken: {
          type: "object",
          properties: {
            accessToken: {
              type: "string",
              example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3In0.signature"
            },
            accessTokenExpiresAt: {
              type: "string",
              format: "date-time",
              example: "2026-12-11T13:00:00.000Z"
            },
            refreshTokenExpiresAt: {
              type: "string",
              format: "date-time",
              example: "2027-12-10T13:00:00.000Z",
              description: "Unchanged from sign-in."
            }
          }
        }
      }
    }
  },
  // 2. Point to the files that contain your routes and Swagger comments
  apis: ["./docs/*.yaml"], // Adjust this path to match your project structure
}

export const swaggerSpec = swaggerJsdoc(swaggerOptions)
