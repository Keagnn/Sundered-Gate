# Sundered Gate

Mobile- and desktop-friendly browser action roguelite in development. An exile trapped between Heaven and Hell crosses the ancient broken threshold.

## Start locally

Requires Node 20+. No dependencies to install.

```bash
npm run dev
```

Visit http://localhost:3000. The home screen has **Play**, **High Scores**, and **My Character**. Use **Play** to enter the existing playable Canvas prototype. You can save an exile name on this device; scores from completed local runs appear on the local leaderboard.

Run `npm run check` to validate source syntax.

## Deployment

The project contains a Vercel-ready static site and serverless leaderboard API. For a genuinely shared global scoreboard, provision Supabase using `docs/supabase.sql`, then configure the server-side environment variables shown in `.env.example`. Do **not** expose the service role key to the browser. Without those values, a hosted deployment cannot accept shared scores.

## Current scope

- Cinematic responsive Heaven/Hell home with interactive navigation.
- High Scores shows live API results, explicitly marked local in development.
- My Character stores a nickname on this browser and pre-fills the run submission form. Equipment customization is future work.
- Play links to the original top-down auto-attacking playable combat prototype, renamed for Sundered Gate. This is *not* the final art or combat system.
- Game design and 60+ FPS animation **targets** are described in `docs/`; they are specifications rather than finished gameplay features.

## Technical notes

Native HTML, CSS, SVG and browser Canvas on the frontend, with Node HTTP in development and Vercel serverless handlers for deployed sessions and scores. Backend validates run tokens and basic plausible stats; it is not fully cheat-proof or production anti-abuse hardened.

## Visual design (0.3)

The browser home screen now uses an original cinematic dark-fantasy background (`public/sundered-gate-cinematic.webp`) with realistic ruined architecture, angelic light and infernal fissures. CSS/Canvas colors were shifted from neon sci-fi to charcoal, weathered stone, brass, ash and ember. Menu buttons remain real accessible HTML controls on phone and desktop. The gameplay entities are still temporary geometric prototypes; a realistic character/enemy art pass is a future phase.


## Menu soundtrack

The home screen uses **“Juggernaut” by Scott Buckley** (3:42) as a looping, local MP3 file at `public/audio/juggernaut-scott-buckley.mp3` (generated from repository audio parts by `npm run build` or `npm run dev`). A visible music toggle controls playback, and a saved mute preference is respected across visits. Browsers may prevent audio autoplay; the first user interaction or the **Enable Music** button starts playback.

Attribution: **“Juggernaut” by Scott Buckley** — https://www.scottbuckley.com.au/library/juggernaut/ — [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The supplied 320 kbps file was re-encoded to 128 kbps MP3 for web delivery; no changes were made to the composition.

This is the user's chosen soundtrack; no YouTube embed, player, or API is used.


## Player accounts and cloud saves

The game now supports case-insensitive username/password accounts, alongside device-local guest play. Accounts store gold, permanent powers, realm completion and personal run records. In-run abilities/levels reset between runs as usual. Music preference remains device-specific.

**Deployment:** In the existing Supabase project, open SQL Editor and run all of [docs/accounts.sql](docs/accounts.sql) once. Retain the existing Vercel environment variables in .env.example. The migration adds private account tables and functions without modifying the leaderboard. Never expose the service-role key. Until the migration is applied, cloud registration and login will be unavailable; guest gameplay is unaffected.

Local development without Supabase stores test accounts in the ignored `.local-data/accounts.json` file. Do not use this development storage on production.

Passwords are salted and hashed with scrypt; opaque session tokens are stored hashed and supplied via an HttpOnly, SameSite cookie (Secure on Vercel). Login and registration are throttled across instances. Purchases deduct gold atomically on the backend, and cumulative run checkpoints prevent double-credit on retry. Gold and run statistics still originate in the browser and are not cheat-proof. Keep a backup of your password: email-based password recovery is not implemented. Guest progress can be copied into a newly created account, not into an existing account.
