# Tik Fynum

Arabic-first live-streaming tools platform for creators: gift alerts, overlays,
goals, an AI commentator, a TTS reader, chat screen, games and challenges,
Streamlabs, social links, Kick tools, appearance & alerts, voice interaction,
and a studio & design section — with Arabic/English toggle.

## What's inside

- `client/` — React + TypeScript + Tailwind client (login, dashboard)
- `server/` — typed server actions (accounts, Google sign-in, dashboard settings)
- `drizzle/` — SQL migrations

Sign-in supports email/password and Google (code-based device flow).
Dashboard settings are saved per account.

Note: the login background photo (`client/src/assets/login-bg.jpg`) is not
included in this snapshot; add your own image at that path.
