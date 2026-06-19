# SubManager — Subscription Tracker (SaaS)

A full-stack web app that keeps all your subscriptions in one place: it adds up
how much you spend per month and year, reminds you about upcoming charges, and
flags **forgotten subscriptions** that quietly drain your money.

Live demo: _add your deployed URL here_

## Features

- **Accounts** — sign up / log in, passwords hashed with bcrypt, JWT sessions (httpOnly cookie + Bearer fallback)
- **Worldwide catalog** — 40+ popular services with **multiple tiers** (Netflix Standard/Premium, Spotify Individual/Family, ChatGPT Plus/Pro, …)
- **Search** — filter the catalog instantly
- **Custom subscriptions** — add your own if it's not in the list (name, price, billing cycle, category)
- **Dashboard** — monthly/yearly spend + category donut chart
- **Upcoming charges** — what bills this week
- **Forgotten detection** — subs unused for 30+ days and how much they waste
- Per-user data isolation

## Note on "logging in through Netflix/Spotify"

Services like Netflix or Spotify don't let third-party apps read your
subscription status, and asking for someone's Netflix password to "check" it is
credential harvesting (a phishing pattern). So SubManager works like every legit
tracker — you add subscriptions yourself from a catalog or as a custom entry.

## Tech stack

| Layer    | Tech                                              |
|----------|---------------------------------------------------|
| Frontend | React 18 · TypeScript · Vite · Recharts · lucide  |
| Backend  | Node · Express · PostgreSQL (`pg`)                |
| Auth     | bcryptjs · JWT · httpOnly cookies                 |

## Run locally

You need **Node.js** and a **Postgres database**. Easiest free option:
[Neon](https://neon.tech) — sign up, create a project, copy the connection string.

### 1. Backend
```bash
cd backend
cp .env.example .env        # then put your DATABASE_URL inside
npm install
npm start                   # -> http://localhost:4000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev                 # -> http://localhost:5173
```

Open http://localhost:5173, sign up, and you're in.

## Deploy (free, ~15 min)

Three free services: **Neon** (database), **Render** (backend), **Vercel** (frontend).

1. **Push to GitHub.** Create a repo and push this project.

2. **Database — Neon.** You already have a `DATABASE_URL` connection string. Keep it handy.

3. **Backend — Render.**
   - New + → Web Service → connect your GitHub repo.
   - Root directory: `backend`, Build: `npm install`, Start: `npm start`.
   - Environment variables:
     - `DATABASE_URL` = your Neon string
     - `JWT_SECRET` = any long random string
     - `NODE_ENV` = `production`
     - `CLIENT_URL` = leave blank for now (fill after step 4)
   - Deploy. Note the URL, e.g. `https://submanager-api.onrender.com`.
   - (A `render.yaml` blueprint is included to speed this up.)

4. **Frontend — Vercel.**
   - Add New → Project → import the same repo.
   - Root directory: `frontend`. Framework: Vite (auto-detected).
   - Environment variable: `VITE_API_URL` = your Render backend URL (from step 3).
   - Deploy. Note the URL, e.g. `https://submanager.vercel.app`.

5. **Connect them.** Back in Render, set `CLIENT_URL` to your Vercel URL and
   redeploy. Done — share the Vercel link, anyone can use it.

> Render's free tier sleeps after inactivity, so the first request after a pause
> may take ~30–50s to wake up. That's normal for free hosting.

## API

| Method | Endpoint                  | Auth | Purpose                       |
|--------|---------------------------|------|-------------------------------|
| POST   | `/api/auth/register`      | —    | create account + sign in      |
| POST   | `/api/auth/login`         | —    | log in                        |
| POST   | `/api/auth/logout`        | —    | clear session                 |
| GET    | `/api/auth/me`            | 🔒   | current user                  |
| GET    | `/api/catalog`            | —    | services + tiers              |
| GET    | `/api/subscriptions`      | 🔒   | list my subscriptions         |
| POST   | `/api/subscriptions`      | 🔒   | add                           |
| PUT    | `/api/subscriptions/:id`  | 🔒   | update                        |
| DELETE | `/api/subscriptions/:id`  | 🔒   | delete                        |
| GET    | `/api/stats`              | 🔒   | spend, upcoming, forgotten    |

## Roadmap

- Email / push reminders before each charge
- Auto-detect subscriptions from bank statements (Plaid / GoCardless)
- Multi-currency · spend-trend charts · CSV export
- Docker + docker-compose

---
Built by **StillJun**
