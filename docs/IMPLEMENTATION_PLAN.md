# Implementation plan

## Stage 0 — foundation
- Import the existing NOVA RUN playable Canvas prototype and backend.
- Rename UI, package, assets and server to Sundered Gate.
- Deploy responsive site with publicly visible leaderboard backed by Supabase or equivalent.

## Stage 1 — combat responsiveness
- Separate animation state from gameplay state with anticipation / active / recovery for each attack.
- Add fixed-step combat update, interpolation and consistent hitbox timing.
- Add aim-facing and turn lean; preserve responsive mobile joystick movement.
- Prototype one cancelable dash before promising dash/parry cancellation in other moves.

## Stage 2 — impact / threat clarity
- Light / heavy hitstop scoped to combat simulation.
- Directional screen shake with motion-reduction setting.
- Celestial gold geometry vs infernal ember smoke / scorch signatures.
- Dedicated telegraph and hostile projectile rendering pass above ambient debris.

## Stage 3 — living breach
- Broken Threshold floor cracks, shafts, floating masonry and chain interpolation.
- Visual ramp tied to run progress; capped ash, culling and responsive DPR.
- Hybrid Convergence attack and combined VFX.

## Stage 4 — validation
- 60 FPS performance goal and degraded-quality mode for weaker devices.
- Mobile and desktop input latency, readability, collision and accessibility checks.
- Leaderboard score integrity, load/rate limits, moderation and shared persistence.

**Status:** Design docs started. Do not consider implementation complete until code is present on the default branch and gameplay tested.
