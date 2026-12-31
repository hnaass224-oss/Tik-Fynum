# Tik Fynum

Arabic-first live-streaming tools platform for creators: gift alerts, overlays,
goals, an AI commentator, a TTS reader, chat screen, games and challenges,
Streamlabs, social links, Kick tools, appearance & alerts, voice interaction,
and a studio & design section — with Arabic/English toggle.

## Run locally

```bash
npm install
npm run build
npm start        # http://localhost:3000
```

## Deploy on Render

This repo ships a `render.yaml` blueprint (free web service, Node 24).
Create a Blueprint from this repository in Render, or a Web Service with:

- Build command: `npm install && npm run build`
- Start command: `npm start`

Optional environment variables for Google sign-in:

- `GOOGLE_CLIENT_ID` — Web OAuth client ID
- `GOOGLE_DEVICE_CLIENT_ID` — "TVs and Limited Input devices" OAuth client ID
- `GOOGLE_DEVICE_CLIENT_SECRET` — its secret

Note: data is stored in a local SQLite file. On Render's free plan the
filesystem is ephemeral, so accounts and settings reset on redeploy/restart
unless a persistent disk or external database is attached.

## What's inside

- `client/` — React + TypeScript + Tailwind client (login, dashboard)
- `server.mjs` — standalone Node server (static client + `/actions` API, SQLite)
- `server/` + `drizzle/` — original typed actions/schema and SQL migrations
