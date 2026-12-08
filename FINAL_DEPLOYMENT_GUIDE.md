# CAMPUSCLICK (SmartCampus) — FINAL DEPLOYMENT GUIDE

This guide covers deploying **CampusClick** to:
- **Database:** MongoDB Atlas
- **Backend:** Render (Node.js + Express + Persistent Disk for `/api/files/*`)
- **Frontend:** Vercel (React + Vite)

---

## 1. MongoDB Atlas Setup

1. Create a free/shared or dedicated cluster in [MongoDB Atlas](https://cloud.mongodb.com/).
2. Create a Database User with `readWrite` permissions on database `smart_classroom`.
3. Under **Network Access**, allow Render outbound IPs (or `0.0.0.0/0` if using dynamic Render IPs, protected by strong credentials + TLS).
4. Copy your SRV connection string:
   ```text
   mongodb+srv://<USERNAME>:<PASSWORD>@<CLUSTER_HOST>/smart_classroom?retryWrites=true&w=majority
   ```
   *(You supply `<USERNAME>`, `<PASSWORD>`, and `<CLUSTER_HOST>` as `MONGODB_URI` in Render.)*

### Migrating Existing Local Data to Atlas (Safe, Non-Destructive)
If you want to transfer your existing local `smart_classroom` records to Atlas:
```powershell
# 1. Export local database (from backend/)
mongodump --uri="mongodb://127.0.0.1:27017/smart_classroom" --out="./backups/atlas_export"

# 2. Import into MongoDB Atlas (do NOT use --drop on an already-populated Atlas DB)
mongorestore --uri="<YOUR_MONGODB_ATLAS_URI>" --nsInclude="smart_classroom.*" "./backups/atlas_export"
```
Or, to initialize a fresh Atlas database with demo data (only on an empty database):
```powershell
# Set MONGODB_URI in backend/.env temporarily or run via Render shell:
npm run seed
```

---

## 2. Backend Deployment on Render

1. Push the repository to GitHub (never commit `.env` or `backend/backups/`).
2. In Render, click **New → Blueprint** (uses `render.yaml` at repo root) OR **New → Web Service** with:
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start` (`node server.js`)
   - **Health Check Path:** `/api/health`
3. **Persistent Disk (Required for Uploaded Files):**
   - Attach a Render Disk mounted at `/var/data/uploads` (`1 GB` or larger).
   - Uploaded assignment attachments, study materials, and student submissions are stored in `${UPLOAD_DIR}/resources` and `${UPLOAD_DIR}/submissions` and served only through authenticated `/api/files/*` routes.
4. **Backend Environment Variables (Render Dashboard → Environment):**

| Variable | Value / Example | Required |
|---|---|---|
| `MONGODB_URI` | *(Supply your MongoDB Atlas SRV URI)* | **Yes** |
| `JWT_SECRET` | *(Supply a 32+ char random secret)* | **Yes** |
| `NODE_ENV` | `production` | **Yes** |
| `CLIENT_URL` | `https://<your-project>.vercel.app` *(comma-separated if multiple)* | **Yes** |
| `JWT_EXPIRE` | `7d` | Recommended |
| `MAX_FILE_SIZE_MB` | `5` | Recommended |
| `UPLOAD_DIR` | `/var/data/uploads` *(must match Render Disk mount path)* | **Yes (for persistence)** |

---

## 3. Frontend Deployment on Vercel

1. In Vercel, import your GitHub repository and configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. `frontend/vercel.json` is already configured with SPA rewrites (`/(.*) -> /index.html`) so refreshing nested routes (`/admin/academics`, `/teacher/marks`, `/assignments/:id`) works without 404s.
3. **Frontend Environment Variables (Vercel Project → Settings → Environment Variables):**

| Variable | Value | Required |
|---|---|---|
| `VITE_API_BASE_URL` | `https://<your-render-service>.onrender.com/api` | **Yes** |

*(Never place `MONGODB_URI` or `JWT_SECRET` in Vercel environment variables.)*

4. After Vercel deploys and gives you `https://<your-project>.vercel.app`, ensure `CLIENT_URL` in Render matches that exact URL (no trailing slash) and redeploy Render if changed.

---

## 4. Post-Deployment Verification

1. **Backend Health:** Visit `https://<your-render-service>.onrender.com/api/health` -> expect `200` `{ "success": true, "status": "ok", "database": "connected" }`.
2. **Public `/uploads` Blocked:** Visit `https://<your-render-service>.onrender.com/uploads/anything` -> expect `404`.
3. **Frontend Login & Routing:** Open `https://<your-project>.vercel.app/login`, sign in as Admin, Teacher, and Student, and refresh `/admin/academics` and `/teacher/dashboard` to verify SPA rewrites.
4. **File Upload & Authenticated Download:** Upload a study material as Teacher and download it as Student to confirm Render Persistent Disk + `Content-Disposition` CORS header work end-to-end.

---

## 5. Common Deployment Errors & Fixes

| Symptom | Cause | Fix |
|---|---|---|
| CORS error in browser console | `CLIENT_URL` in Render missing or has trailing `/` | Set `CLIENT_URL=https://your-app.vercel.app` (exact origin, no trailing `/`). |
| `/api/health` returns `503 degraded` | Invalid `MONGODB_URI` or Atlas IP access blocked | Verify `MONGODB_URI` in Render and whitelist Render IPs / `0.0.0.0/0` in Atlas Network Access. |
| Refreshing `/admin/students` gives Vercel `404` | Missing SPA rewrite | Ensure `Root Directory` is `frontend` so `frontend/vercel.json` is used. |
| Downloaded files lose original filename | `Content-Disposition` blocked by CORS | Already fixed in `backend/server.js` (`exposedHeaders: ['Content-Disposition']`). |
| Uploaded files disappear after Render redeploy | `UPLOAD_DIR` not pointing to mounted disk | Mount Render Disk at `/var/data/uploads` and set `UPLOAD_DIR=/var/data/uploads`. |
