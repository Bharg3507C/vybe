# Deploying VYBE

VYBE has two parts with different hosting needs:

| Part      | What it is                          | Where to host                         |
|-----------|-------------------------------------|---------------------------------------|
| Frontend  | Vite static build (React + R3F)     | **Vercel** (or Netlify / static host) |
| Backend   | Express + **Socket.IO** (WebSockets)| **Render / Railway / Fly.io** (a persistent server) |

> ⚠️ The backend **cannot run on Vercel.** Vercel is serverless — it can't hold
> WebSocket connections or the in-memory room state. Deploy it to a host that runs a
> long-lived Node process.

---

## 1. Deploy the backend first (Render example)

1. Push this repo to GitHub (already done).
2. On [render.com](https://render.com) → **New → Blueprint**, point it at this repo.
   Render reads `render.yaml` and provisions `vybe-backend`.
   - Or **New → Web Service** manually with:
     - Root directory: `backend`
     - Build: `npm install`
     - Start: `npm start`
3. Add an environment variable **`YOUTUBE_API_KEY`** (your YouTube Data API v3 key).
   `YOUTUBE_REGION` defaults to `US`.
4. Deploy. Copy the resulting URL, e.g. `https://vybe-backend.onrender.com`.

## 2. Deploy the frontend to Vercel

1. On [vercel.com](https://vercel.com) → **Add New → Project** → import this repo.
2. Vercel reads `vercel.json` at the repo root:
   - Build: `cd frontend && npm install && npm run build`
   - Output: `frontend/dist`
   - Framework: Vite
3. Add an environment variable:
   - **`VITE_API_URL`** = your backend URL from step 1
     (e.g. `https://vybe-backend.onrender.com`)
4. Deploy.

The frontend uses `VITE_API_URL` for both REST (`/api/...`) and the Socket.IO
connection. If it's unset, it falls back to the local dev proxy (`localhost:5003`).

## 3. (Optional) Lock down CORS

For production you may want to restrict the backend CORS from `*` to your Vercel
domain. In `backend/src/server.js`:

```js
const ORIGIN = process.env.CLIENT_ORIGIN || '*'
const io = new Server(httpServer, { cors: { origin: ORIGIN } })
app.use(cors({ origin: ORIGIN }))
```

Then set `CLIENT_ORIGIN=https://your-app.vercel.app` on the backend host.

## Local development

```bash
# terminal 1
cd backend && npm install && cp .env.example .env   # add your key
npm run dev

# terminal 2
cd frontend && npm install && npm run dev
```

Leave `VITE_API_URL` unset locally — the Vite proxy forwards `/api` to `:5003`.
