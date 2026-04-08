# Facebook Clone MVP (Dynamic Likes + Real-Time Updates)

A full-stack Facebook clone MVP built with Next.js and Node/Express, featuring a real-time feed, likes, and authentication.

This project implements a monolithic MVP architecture with:

- `client`: Next.js frontend (auth, post feed, create post, optimistic likes)
- `server`: Express API + Socket.IO (REST + real-time like/unlike events)
- PostgreSQL for persistent data (`users`, `posts`, `likes`)
- Redis (optional but supported) for short-lived like count caching

## MVP Features

- User registration and login with JWT
- Create/read/delete posts
- Like and unlike posts
- Optimistic UI for likes on the frontend
- Debounced like button requests
- WebSocket events: `post_liked`, `post_unliked`

## API Endpoints

- `POST /api/register`
- `POST /api/login`
- `GET /api/users/:id`
- `POST /api/posts`
- `GET /api/posts`
- `GET /api/posts/:id`
- `DELETE /api/posts/:id`
- `POST /api/posts/:id/like`
- `DELETE /api/posts/:id/like`

## Database Schema

Defined in `server/src/sql/schema.sql`:

- `users`
- `posts` (contains denormalized `likes_count`)
- `likes` (contains `UNIQUE (user_id, post_id)`)

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Start PostgreSQL + Redis:

```bash
docker compose up -d
```

3. Configure backend env:

```bash
copy server/.env.example server/.env
```

4. Run DB migration + seed:

```bash
npm run migrate --workspace server
npm run seed --workspace server
```

5. Start backend and frontend in separate terminals:

```bash
npm run dev:server
npm run dev:client
```

6. Open the app:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:4000`

## Real-Time Events

The backend emits:

- `post_created`: post payload
- `post_liked`: `{ post_id, new_likes_count }`
- `post_unliked`: `{ post_id, new_likes_count }`

The frontend listens and updates like counts live for all connected clients.

## Notes

- Redis is optional. If `REDIS_URL` is not set, the app works without caching.
- JWT auth is currently passed via `Authorization: Bearer <token>`.
- This is an MVP foundation and is ready for extensions like comments, notifications, and friendship graph.

## Run Without Docker (Memory Mode)

If you do not have Postgres or Docker installed, you can run the API in memory-only mode:

1. Create `server/.env` with:

```bash
USE_MEMORY_DB=true
JWT_SECRET=dev-only-secret
CLIENT_ORIGIN=http://localhost:3000
PORT=4000
```

If you change the API port (for example `PORT=4001`), set the client env too:

```bash
NEXT_PUBLIC_API_URL=http://localhost:4001
```

2. Start backend and frontend:

```bash
npm run dev:server
npm run dev:client
```

Memory mode resets data when the server restarts.
