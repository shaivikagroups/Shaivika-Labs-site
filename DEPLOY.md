# Deploy SHAIVIKA LABS

Follow the steps in this order. Each step gives you one value that the next step needs.

You need: a GitHub account, a Render account, a Vercel account, and the Supabase project
(`https://athlkjyzmrmmsskhxqgq.supabase.co`).

Do not run `npm run db:seed` on the live site. It deletes every row.

---

## 1. GitHub — put the code online

The local repo is ready (branch `main`, commit `d8d60c5`). It has no remote yet.

1. Open https://github.com/new
2. Name: `shaivika-labs`. Set **Private**. Do not add a README, `.gitignore` or licence.
3. Click **Create repository**.
4. In the project folder, run these lines. Replace `YOUR-USERNAME`.

```bash
git remote add origin https://github.com/YOUR-USERNAME/shaivika-labs.git
git push -u origin main
```

5. Check that `server/.env` and `web/.env.local` are **not** on GitHub. They hold secrets.
   `render.yaml`, `DEPLOY.md` and `server/.env.example` must be there.

Done when: the repo shows the folders `server`, `web` and the file `render.yaml`.

---

## 2. Render — the API

1. Open https://dashboard.render.com/blueprints and click **New Blueprint Instance**.
2. Connect GitHub and pick `shaivika-labs`.
3. Render reads `render.yaml`. It asks for the values marked `sync: false`. Fill them:

| Key | Value |
| --- | --- |
| `DATABASE_URL` | The Supabase **Session pooler** string. Copy it from `server/.env`, or Supabase → Project Settings → Database → Connection string → Session pooler. Add `?sslmode=require` at the end. |
| `CORS_ORIGIN` | `https://example.vercel.app` for now. You replace it in step 3. |
| `SUPABASE_URL` | `https://athlkjyzmrmmsskhxqgq.supabase.co` |
| `SUPABASE_ANON_KEY` | Copy from `server/.env`, or Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Copy from `server/.env`. Server only. Never put it in the web app. |

4. Click **Apply**. Wait for the status **Live**.
5. Open `https://<your-service>.onrender.com/api/health`.
   Done when it shows `{"ok":true,"storage":"supabase","db":"up"}`.
6. Copy the service URL. You need it in step 3.

Notes:
- Do not set `API_PORT`. Render gives the port in `PORT` and the API uses it.
- Leave `API_HOST` empty. The API listens on `0.0.0.0` when `NODE_ENV=production`.
- The free plan sleeps after 15 minutes with no traffic. The first request then takes
  about 50 seconds to wake it.
- No disk is needed. Files go to Supabase Storage.

Done when: `/api/health` returns `ok: true`.

---

## 3. Vercel — the website

1. Open https://vercel.com/new and import the `shaivika-labs` repo.
2. Set **Root Directory** to `web`. Framework shows **Next.js**.
3. Add these Environment Variables (Production and Preview):

| Key | Value |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://<your-service>.onrender.com/api` |
| `API_PROXY` | `https://<your-service>.onrender.com` |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://athlkjyzmrmmsskhxqgq.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Copy from `web/.env.local`, or Supabase → Project Settings → API |

4. Click **Deploy**. Wait for **Ready**.
5. Copy the site URL, for example `https://shaivika-labs.vercel.app`.
6. Go back to Render → your service → **Environment**. Set `CORS_ORIGIN` to that URL
   (no slash at the end) and save. Render restarts.

Done when: the site opens and sign-in works.

---

## 4. Supabase — links, mail and limits

**4.1 Site links**

1. Open https://supabase.com/dashboard/project/athlkjyzmrmmsskhxqgq/auth/url-configuration
2. **Site URL**: your Vercel URL.
3. **Redirect URLs**: add your Vercel URL, and `https://<your-site>.vercel.app/**`.
4. Save.

Without this step, a confirmation link sends the user to `localhost`.

**4.2 Mail sender (no domain needed)**

Keep **Confirm email** ON. Then set a real sender:

1. Make an app password for a Gmail account:
   https://myaccount.google.com/apppasswords (turn on 2-Step Verification first).
2. Open https://supabase.com/dashboard/project/athlkjyzmrmmsskhxqgq/auth/smtp
3. Turn **Enable Custom SMTP** on and fill:

| Field | Value |
| --- | --- |
| Host | `smtp.gmail.com` |
| Port | `465` |
| Username | your full Gmail address |
| Password | the 16-letter Gmail app password |
| Sender email | the same Gmail address |
| Sender name | `SHAIVIKA LABS` |

4. Save. Then open https://supabase.com/dashboard/project/athlkjyzmrmmsskhxqgq/auth/rate-limits
   and raise **Emails sent** from 30 to 100 per hour.

Without custom SMTP, Supabase sends only to your team addresses, 2 mails an hour.
Later, buy a domain and move to Resend. Only the Supabase form changes.

**4.3 Admin account**

The admin is `admin@shaivika.dev`. The password is already set. Change it before you
share the site: Authentication → Users → the user → **Reset password**, or let the user
use "Forgot password".

---

## 5. After the deploy — check these

1. `https://<api>/api/health` shows `ok: true`.
2. The site opens on Vercel.
3. Sign in as the admin.
4. Sign up with a new address. The mail arrives, and the link works.
5. Upload one file to a project. The file opens again after a reload.
6. Send one contact message from the site.
7. Delete the test user and the test rows you made.

---

## 6. Common errors

| What you see | Cause and fix |
| --- | --- |
| `ok: false, db: down` on `/api/health` | Wrong `DATABASE_URL`, or `DATABASE_SSL=true` is missing. |
| Browser says "Cannot reach the API" | `NEXT_PUBLIC_API_URL` is wrong, or the Render service is asleep. |
| CORS error in the browser console | `CORS_ORIGIN` on Render does not match the site URL. No slash at the end. |
| `Email address not authorized` on signup | Custom SMTP is not saved in Supabase (step 4.2). |
| `429 over_email_send_rate_limit` | You passed 2 mails an hour with the built-in sender. Set up SMTP. |
| Confirmation link opens `localhost` | Supabase Site URL is not the Vercel URL (step 4.1). |
| Upload fails on Render | `SUPABASE_SERVICE_ROLE_KEY` is missing, so the API tried the local disk. |
| Render build fails after a push | Run `cd server && npm install` locally and commit `package-lock.json`. |

---

## 7. Local seed (development only)

```bash
cd server
SEED_PASSWORD="pick-a-long-password" npm run db:seed
```

The seed refuses to run when `NODE_ENV=production`. It also refuses to run when
`SEED_PASSWORD` is missing. It deletes every row, so use it only on a test database.
