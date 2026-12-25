# School Diary

Full-stack School Student Digital Diary built with Next.js App Router (`/client`), Express.js (`/server`), MongoDB Native Driver, and Better Auth.

## Environment Configuration

### Backend (`/server/.env`)

Copy [server/.env.example](server/.env.example) to `server/.env`:

- `PORT`: Backend server port (default `5000`).
- `NODE_ENV`: `development`, `production`, or `test`.
- `CLIENT_URL`: Primary frontend origin (e.g., `http://localhost:3000` locally, `https://app.example.com` in production). Used for CORS and Better Auth `trustedOrigins`.
- `BETTER_AUTH_URL`: Public URL of the backend API (e.g., `http://localhost:5000` locally, `https://api.example.com` in production). Defaults to `http://localhost:<PORT>` if omitted locally.
- `BETTER_AUTH_SECRET`: Secret key for signing Better Auth sessions/cookies (minimum 32 characters; required in production).
- `TRUSTED_ORIGINS`: Optional comma-separated list of additional allowed origins for CORS and Better Auth.
- `MONGODB_URI`: MongoDB connection string.
- `DB_NAME`: Database name (`school_diary`).

### Frontend (`/client/.env.local`)

Copy [client/.env.example](client/.env.example) to `client/.env.local`:

- `NEXT_PUBLIC_API_URL`: Public URL of the backend Express server (e.g., `http://localhost:5000` locally, `https://api.example.com` in production).

### Production Cookie & Proxy Notes

- When `NODE_ENV=production` and `BETTER_AUTH_URL` uses `https://`, Express enables `trust proxy` (`1`) and Better Auth configures `HttpOnly`, `Secure`, `SameSite=None` session cookies so credentialed cross-origin requests between the frontend and backend domains work over HTTPS.
- In local HTTP development, cookies use `SameSite=Lax` with `Secure=false`.
