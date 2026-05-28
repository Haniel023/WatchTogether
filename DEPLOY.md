# WatchTogether — Deployment Guide

This app uses a **custom Node.js server** (Socket.io + Next.js) so it **cannot be deployed on Vercel's serverless tier**. You need a platform that runs a persistent Node.js process.

---

## Option A — Railway (Easiest, recommended)

Railway runs your Node.js server directly and is the simplest option.

### Steps

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "initial commit"
   gh repo create watchtogether --public --source=. --push
   ```

2. **Create a Railway project**
   - Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
   - Select your `watchtogether` repository

3. **Set the root directory**
   - In Railway settings → Source: set "Root Directory" to `apps/web`

4. **Set environment variables** in Railway:
   ```
   NODE_ENV=production
   PORT=3000
   NEXT_PUBLIC_SOCKET_URL=https://your-app.railway.app
   NEXT_PUBLIC_APP_URL=https://your-app.railway.app
   ```

5. **Set the start command**
   - Settings → Deploy → Start Command: `node server.ts` (via tsx, which is in devDeps)
   - Or add to `apps/web/package.json` scripts: `"start:prod": "node --import tsx/esm server.ts"`

6. **Deploy** — Railway detects `package.json` and runs `npm start` automatically.

7. **Update extension** — in `extension/src/shared/constants.ts`, change:
   ```ts
   "https://watchtogether.app"  // → your Railway URL
   ```
   Then rebuild: `cd extension && node build.mjs`

---

## Option B — Fly.io

Good for more control over regions and scaling.

### `apps/web/Dockerfile`
```dockerfile
FROM node:22-alpine AS base
WORKDIR /app

# Install root workspace
COPY package*.json ./
COPY apps/web/package*.json ./apps/web/
RUN npm install --workspace=apps/web

# Copy source
COPY tsconfig.base.json ./
COPY apps/web ./apps/web

# Build Next.js
RUN npm run build --workspace=apps/web

EXPOSE 3000
ENV NODE_ENV=production
CMD ["npx", "--prefix", "apps/web", "tsx", "apps/web/server.ts"]
```

### Deploy
```bash
cd apps/web
fly launch --name watchtogether --region sin
fly secrets set NODE_ENV=production NEXT_PUBLIC_SOCKET_URL=https://watchtogether.fly.dev
fly deploy
```

---

## Option C — DigitalOcean App Platform / Render

Both support custom start commands and persistent Node.js processes.

- **Root directory**: `apps/web`
- **Build command**: `npm install && npm run build`
- **Start command**: `npm start`
- Set environment variables as listed above.

---

## Browser Extension (after deployment)

Once the web app is deployed:

1. Update the production URL in `extension/src/shared/constants.ts`:
   ```ts
   export const SERVER_URL = "https://your-production-domain.com";
   ```

2. Rebuild the extension:
   ```bash
   cd d:\WatchTogether\extension
   node build.mjs
   ```

3. Load in Chrome:
   - Open `chrome://extensions`
   - Enable "Developer mode" (top right)
   - Click "Load unpacked"
   - Select `d:\WatchTogether\extension\dist`

4. For distribution, zip the `extension/dist` folder and submit to the Chrome Web Store.

---

## Local Development

```bash
# Start the web app (dev mode with hot reload)
cd d:\WatchTogether
npm run dev

# Rebuild extension after changes
cd extension
node build.mjs
```

The app runs at http://localhost:3000. Open two browser tabs to test YouTube sync.

---

## Production Checklist

- [ ] Web app deployed and accessible at a public HTTPS URL
- [ ] `NEXT_PUBLIC_SOCKET_URL` env var set to that URL
- [ ] Extension rebuilt with production `SERVER_URL`
- [ ] Extension loaded in Chrome from `extension/dist`
- [ ] Test: Create a room in two tabs, paste a YouTube URL, confirm play/pause syncs
- [ ] Test: Join a room via room code on a second device
