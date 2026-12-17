# To-Do App

A per-user todo app with Express, MongoDB, and a vanilla JavaScript frontend.

## Features

- Username/password signup and login
- JWT stored in an httpOnly cookie
- Session invalidation on logout via token version
- Per-user todo create, list, complete, and delete
- Health and readiness endpoints
- Inline validation/status messages

## Requirements

- Node.js 22+
- MongoDB Atlas cluster or local MongoDB

## Setup

```powershell
copy .env.example .env
npm install
```

Edit `.env`:

```env
MONGO_URI=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/todoapp?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_characters
PORT=3000
NODE_ENV=development
```

Run:

```powershell
npm start
```

Open `http://localhost:3000`.

## Scripts

| Command                | Purpose                           |
| ---------------------- | --------------------------------- |
| `npm start`            | Start the production-style server |
| `npm run dev`          | Start with Node watch mode        |
| `npm run check`        | Syntax-check all JavaScript files |
| `npm run lint`         | Run ESLint                        |
| `npm run format`       | Check formatting                  |
| `npm run format:write` | Apply formatting                  |
| `npm test`             | Run API tests                     |

## API

| Method   | Endpoint         | Auth | Purpose                    |
| -------- | ---------------- | ---- | -------------------------- |
| `GET`    | `/healthz`       | No   | Liveness check             |
| `GET`    | `/readyz`        | No   | Database readiness check   |
| `POST`   | `/api/signup`    | No   | Create account             |
| `POST`   | `/api/login`     | No   | Log in                     |
| `POST`   | `/api/logout`    | Yes  | Invalidate current session |
| `GET`    | `/api/me`        | Yes  | Current user               |
| `GET`    | `/api/todos`     | Yes  | List user's todos          |
| `POST`   | `/api/todos`     | Yes  | Create todo                |
| `PUT`    | `/api/todos/:id` | Yes  | Set completed state        |
| `DELETE` | `/api/todos/:id` | Yes  | Delete todo                |

## Auth/session notes

Passwords are hashed with bcrypt. A 1-day JWT is stored in an httpOnly cookie. Each user has a
`tokenVersion`; logout increments it, so old tokens stop working immediately. The browser treats any
`401` as a logged-out state.

## Production notes

- Use HTTPS and set `NODE_ENV=production` so cookies get the `secure` flag.
- Keep Atlas IP allowlist and database user roles least-privilege.
- Rotate `JWT_SECRET` and other secrets regularly.
- Use a process manager/container platform and forward SIGTERM for graceful shutdown.
- Add rate limiting, CSRF protection, structured logging, and monitoring before internet exposure.

## Known limits

- No email verification, password reset, or refresh-token rotation yet.
- No rate limiting or CSRF token layer yet.
- Todo APIs do not yet support pagination or filtering.
