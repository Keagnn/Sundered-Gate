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
