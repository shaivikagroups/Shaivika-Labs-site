# SHAIVIKA LABS

A complete platform for **learning, research and innovation**.

It has the three modules from the architecture diagram:

| Module | What it does | Where |
| --- | --- | --- |
| 1. Public website | About, domains, experiments, how we work, community, showcase, contact | `/`, `/about`, `/domains`, `/experiments`, `/how-we-work`, `/community`, `/showcase`, `/contact` |
| 2. Secure lab workspace | Login, lab dashboard, projects, tasks, resources, progress, members, audit log | `/workspace` |
| 3. Innovation workspace | Idea submission, prototype → pilot → showcase, votes, comments, analytics | `/innovation` |

The stack is the requested one:

- **Frontend:** Next.js 16 (React 19), App Router
- **Backend:** Node.js + Express 5
- **Database:** PostgreSQL
- **Storage:** AWS S3 or Supabase Storage (local disk in development)
- **Hosting:** Vercel for the web app, any Node host for the API, Supabase/Neon/RDS for PostgreSQL

---

## 1. What runs where

```
shaivika_labs/
├─ web/                    Next.js app (public site + workspaces)
│  ├─ app/
│  │  ├─ page.jsx          home
│  │  ├─ about | domains | experiments | how-we-work | community | contact | showcase
│  │  ├─ login | register
│  │  ├─ workspace/        Module 2 (dashboard, project detail)
│  │  └─ innovation/       Module 3 (board, idea detail, analytics)
│  ├─ app/lib/api.js       small fetch client (token in localStorage)
│  └─ app/components/      Nav, Footer, AuthProvider, UI helpers
├─ server/                 Express API
│  ├─ src/index.js         app + CORS + static uploads + error handler
│  ├─ src/db.js            pg pool, query helpers, transaction helper
│  ├─ src/auth.js          JWT, bcrypt, roles, lab permissions
│  ├─ src/storage.js       S3 driver or local disk driver
│  ├─ src/routes/          auth, public, workspace, ideas, uploads
│  ├─ db/schema.sql        all tables
│  ├─ db/init.js           creates the schema
│  ├─ db/seed.js           demo users, labs, projects, tasks, ideas
│  └─ scripts/dev-db.js    PGlite PostgreSQL for local development
└─ package.json            root scripts (dev, build, db)
```

Ports used in development:

- Web: `http://127.0.0.1:3100`
- API: `http://127.0.0.1:4100`
- Database: `127.0.0.1:5432`

---

## 2. Run it locally (step by step)

### Step 1 – Install

```bash
npm install            # root helper (concurrently)
npm run setup          # installs server/ and web/ packages
```

### Step 2 – Start a PostgreSQL database

Two options:

**Option A (quick demo, no install).** The project includes PGlite, which is PostgreSQL
compiled to WebAssembly. It speaks the normal PostgreSQL protocol, so the API connects to
it in the same way:

```bash
npm run db
```

Data is stored in `server/.pglite`.

**Option B (normal PostgreSQL).** Install PostgreSQL, create a database, then set
`DATABASE_URL` in `server/.env`:

```
DATABASE_URL=postgres://postgres:yourpassword@127.0.0.1:5432/shaivika
```

### Step 3 – Configure the API

```bash
cp server/.env.example server/.env
```

Important values:

| Variable | Meaning |
| --- | --- |
| `API_PORT` | API port (4100) |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long random string. Change it in production. |
| `CORS_ORIGIN` | Comma-separated web origins that may call the API |
| `S3_BUCKET` | Empty = local disk. Set it to use S3/Supabase Storage. |
| `AUTH_PROVIDER` | `local` (demo login) or `supabase` |
| `SUPABASE_*` | Project URL, anon key, service role key (section 9) |

### Step 4 – Create tables and demo data

```bash
npm run db:init
SEED_PASSWORD="pick-a-long-password" npm run db:seed
```

The seed takes the demo password from `SEED_PASSWORD` and refuses to run when
`NODE_ENV=production`.

### Step 5 – Run

```bash
npm run dev
```

This starts the database, the API and the website together. Open
`http://127.0.0.1:3100`.

### Demo accounts

The seed script (`server/db/seed.js`) sets one shared password for these accounts, taken
from `SEED_PASSWORD`. Run the seed only on a development database with no real data. It
refuses to run when `NODE_ENV=production`. Never point it at the live site, and change the
password of every account before you go live.

| Email | Role |
| --- | --- |
| admin@shaivika.dev | Admin (lab manager) |
| priya@shaivika.dev | Researcher |
| sneha@shaivika.dev | Student |
| meera@shaivika.dev | Community |

---

## 3. How the three modules connect

```
Visitor ──> Public site ──> registers ──> Lab workspace ──> Innovation workspace
                                   │              │                 │
                              users, labs    projects, tasks    ideas, votes
                                   └────────── shared PostgreSQL ──┘
```

- A project created in the workspace appears on `/experiments` (public) because both read
  the same `projects` table.
- An idea moves `IDEA → PROTOTYPE → PILOT → SHOWCASE`. Publishing a showcase writes the
  `showcases` table and the public `/showcase` page shows it.
- Analytics read live counts; there is no separate report to update.

---

## 4. Roles and security

Four account roles: `ADMIN`, `RESEARCHER`, `STUDENT`, `COMMUNITY`.

- Every `/api/workspace/*` route needs a valid JWT (`Authorization: Bearer <token>`).
- Lab details are private: only members of the lab (and admins) can read them.
- Only a lab manager, mentor or admin can add members, create resources or approve
  allocations.
- Only the project lead, a lab manager or an admin can edit a project.
- Passwords are hashed with bcrypt. Tokens expire after `JWT_EXPIRES_IN` (7 days).
- Every important write is stored in `audit_logs` and shown in the workspace audit tab.

> This is a solid application-level setup. For production also add HTTPS, rate limiting,
> refresh tokens or cookies with `HttpOnly`, and email verification.

---

## 5. API reference (short)

Public:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/public/stats` | counters for the home page |
| GET | `/api/public/domains` | domains with project counts |
| GET | `/api/public/experiments` | public project list |
| GET | `/api/public/experiments/:id` | public project detail + updates |
| GET | `/api/public/labs` | labs with members/projects count |
| GET | `/api/public/labs/:id` | public lab detail: team + projects |
| GET | `/api/public/showcase` | published showcases |
| POST | `/api/public/contact` | store a contact message |

Auth:

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | create account (`name`, `email`, `password`, `role`) |
| POST | `/api/auth/login` | returns `token` and `user` |
| GET | `/api/auth/me` | current user |
| PATCH | `/api/auth/me` | edit profile |

Workspace (token required):

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/workspace/dashboard` | counters, stages, deadlines |
| GET | `/api/workspace/projects` | filters: `lab_id`, `stage`, `q`, `mine` |
| POST | `/api/workspace/projects` | create project |
| GET | `/api/workspace/projects/:id` | project + tasks + members + updates + allocations |
| DELETE | `/api/workspace/projects/:id/members/:userId` | remove a project member |
| GET | `/api/workspace/messages` | contact inbox (admin, researcher) |
| PATCH | `/api/workspace/messages/:id` | set `handled` |
| PATCH | `/api/workspace/projects/:id` | title, summary, stage, status, progress, due date |
| POST | `/api/workspace/projects/:id/tasks` | add task |
| PATCH | `/api/workspace/tasks/:id` | change status/priority/assignee |
| POST | `/api/workspace/projects/:id/updates` | progress update |
| GET/POST | `/api/workspace/resources` | list / add resource |
| POST | `/api/workspace/allocations` | request a resource |
| PATCH | `/api/workspace/allocations/:id` | approve/reject/return |
| GET/POST | `/api/workspace/labs` | list / create lab |
| GET | `/api/workspace/labs/:id` | lab, members, projects, resources |
| POST | `/api/workspace/labs/:id/members` | add member by email |
| GET | `/api/workspace/audit` | audit log (admin/researcher) |

Innovation:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/ideas` | list with `stage`, `domain`, `q`, `sort=votes` |
| GET | `/api/ideas/:id` | idea + comments + showcase |
| POST | `/api/ideas` | submit idea |
| PATCH | `/api/ideas/:id` | stage/status (author or admin) |
| POST | `/api/ideas/:id/vote` | toggle vote |
| POST | `/api/ideas/:id/comments` | add comment |
| POST | `/api/ideas/:id/showcase` | publish showcase |
| GET | `/api/ideas/meta/analytics` | stages, funnel, domains, monthly |

Uploads:

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/uploads` | multipart `file`, optional `project_id`, max 10 MB |
| GET | `/api/uploads` | my files, or `?project_id=` for a project's files |
| DELETE | `/api/uploads/:id` | delete a file (uploader or admin) |

---

## 6. Storage: local, S3 or Supabase

The driver is picked in this order: `STORAGE_PROVIDER` → Supabase (when the project URL and
service key exist) → S3 (when `S3_BUCKET` exists) → local disk.

**Supabase Storage.** With `AUTH_PROVIDER=supabase`, uploads go to Supabase Storage by
default:

```
STORAGE_PROVIDER=supabase
SUPABASE_STORAGE_BUCKET=lab-files
SUPABASE_SIGNED_URL_SECONDS=604800
```

The bucket is created on the first upload. It stays private; the API returns a fresh signed
link (7 days) for each file. No extra keys are needed because the server already has the
`service_role` key.

**Local (fallback).** Files are written to `server/uploads/<date>/<id>-<name>` and served at
`/uploads/...`. The web app proxies that path to the API.

**AWS S3.** Set in `server/.env`:

```
S3_BUCKET=shaivika-labs
S3_REGION=ap-south-1
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_PUBLIC_URL=https://cdn.example.com   # optional
```

**Supabase Storage (S3 compatible).** Create a bucket, then:

```
S3_BUCKET=lab-files
S3_REGION=ap-south-1
S3_ENDPOINT=https://<project-ref>.supabase.co/storage/v1/s3
S3_FORCE_PATH_STYLE=true
S3_ACCESS_KEY_ID=<storage access key>
S3_SECRET_ACCESS_KEY=<storage secret>
```

Without `S3_PUBLIC_URL` the API returns short-lived signed links.

---

## 7. Deploy

### Database — Supabase or Neon

1. Create a project.
2. Copy the connection string into `DATABASE_URL`. Add `?sslmode=require` and set
   `DATABASE_SSL=true`.
3. Run the schema and seed against it:

```bash
cd server
DATABASE_URL="postgres://...:5432/postgres?sslmode=require" DATABASE_SSL=true node db/init.js
DATABASE_URL="postgres://...:5432/postgres?sslmode=require" DATABASE_SSL=true node db/seed.js
```

Skip the seed on a real deployment if you do not want demo users.

### API — Render, Railway, Fly.io or a VPS

- Root directory: `server`
- Build: `npm install`
- Start: `npm start`
- Health check path: `/api/health`
- Env: `DATABASE_URL`, `DATABASE_SSL`, `JWT_SECRET`, `CORS_ORIGIN`, `AUTH_PROVIDER`,
  `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Set `CORS_ORIGIN` to the
  deployed web URL.
- Do not set `API_PORT` on the host. The host gives the port in `PORT`, and the API uses it.
- Leave `API_HOST` empty. When `NODE_ENV=production` the API listens on `0.0.0.0`, so the host
  can reach it. Locally it listens on `127.0.0.1`.
- Attach a persistent disk only if you keep local file storage. Supabase Storage and S3 remove
  that need. The API and the site use Supabase Storage now, so no disk is needed.
- The `render.yaml` file in the project root is a blueprint for Render. It sets the root
  folder, the start command and the health check. Add the secret values in the dashboard.

### Web — Vercel

- Root directory: `web`
- Framework: Next.js
- Env: `NEXT_PUBLIC_API_URL=https://your-api.example.com/api` and
  `API_PROXY=https://your-api.example.com`

`/uploads` is rewritten to the API by `next.config.mjs`, so images work through the site
domain.

---

## 8. Checks and troubleshooting

```bash
npm run build                 # production build of the web app
curl http://127.0.0.1:4100/api/health
```

| Problem | Fix |
| --- | --- |
| `Cannot reach the API` in the browser | Start the API, and check `CORS_ORIGIN` includes the web origin (`http://127.0.0.1:3100`). |
| `relation "users" does not exist` | Run `npm run db:init`. |
| Login fails with demo data | Run `npm run db:seed`. |
| Port already in use | Change `API_PORT` in `server/.env`, and `NEXT_PUBLIC_API_URL` in `web/.env.local`. |
| Uploads return 404 | Check `server/uploads` exists and the `/uploads` rewrite in `next.config.mjs`. |

---

## 9. Switch to Supabase Auth + Supabase database

The app supports two auth modes. The switch is configuration plus two seed steps.

### 9.1 Create the project

1. Open [supabase.com](https://supabase.com) and create a project. Save the database
   password you choose.
2. Go to **Project Settings → API** and copy:
   - Project URL
   - `anon` public key
   - `service_role` secret key (server only, never in the browser)
3. Go to **Project Settings → Database → Connection string → Session pooler** and copy the
   URL. It looks like
   `postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres`.
4. Optional: **Authentication → Providers → Email** — switch off *Confirm email* for a demo
   so sign-up logs in at once.

### 9.2 API environment (`server/.env`)

```
AUTH_PROVIDER=supabase
SUPABASE_URL=https://<ref>.supabase.co
SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require
DATABASE_SSL=true
```

`CORS_ORIGIN` must still include the website origin.

### 9.3 Web environment (`web/.env.local`)

```
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_API_URL=http://127.0.0.1:4100/api
API_PROXY=http://127.0.0.1:4100
```

### 9.4 Create tables and demo accounts

```bash
cd server
node db/init.js    # tables in Supabase Postgres
node db/seed.js    # Supabase Auth users + demo labs, projects, ideas
```

The seed reads the Supabase admin API, creates the demo accounts (or updates their
password), and writes a profile row with the same id. So the same demo logins still work.
Do not run this seed on the live database, and change the admin password after you deploy.

### 9.5 How the request flows now

```
Browser → Supabase Auth (email + password) → access token
Browser → API  Authorization: Bearer <supabase access token>
API     → verifies the token, loads the profile row (creates it on first use)
API     → PostgreSQL (Supabase) with the service connection
```

The website stores the Supabase session and refreshes it automatically. When
`NEXT_PUBLIC_SUPABASE_URL` is empty the website falls back to the local Express login, so
the demo still works offline.

### 9.6 Notes

- Keep `service_role` on the server only. Never put it in `web/`.
- `db/schema.sql` turns on Row Level Security for every app table. The API connects as the
  database owner, so it still works, while the public anon key reads nothing through
  Supabase's Data API. Add policies only if you want direct table access from the browser.
- Uploads use Supabase Storage automatically (bucket `lab-files`, private, signed links).
  The S3-compatible endpoint also works if you prefer storage access keys.

---

## 10. Ideas for the next step

These are not built, and each is a small addition:

- Email notifications when a task is assigned or an allocation is approved.
- Comment threads on tasks.
- CSV export of analytics.
- Refresh tokens stored in `HttpOnly` cookies instead of `localStorage`.
