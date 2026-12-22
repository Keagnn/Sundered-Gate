# Sundered Gate — Animation & Combat Standard

This document defines the target motion feel and rendering priorities for every future character, weapon, enemy, VFX, and arena.

## Frame performance
- **Target 60+ displayed FPS** on capable phone and desktop browsers. This is a performance target, not a guarantee on every device.
- Use requestAnimationFrame and a bounded fixed-step simulation (e.g. 1/60 second), with interpolation between prior/current transforms where appropriate.
- Animate wings, cloth, chains, orbiting slabs and ash using continuous time-based curves rather than discontinuous state jumps.
- Cap particle counts and active shadows, cull offscreen actors, limit high-DPI canvas scaling on mobile, and avoid per-frame layout/reflow.
- Render demand-dependent effects lower detail on reduced-motion / constrained devices. Honor prefers-reduced-motion for ambient movement.

## Three-stage attacks
1. **Anticipation:** clear pose shift before action. Player fast attacks ~2–4 simulation frames; longer, unmistakable and brightly telegraphed enemy windups.
2. **Active:** abrupt release and clear impact frame; stretched silhouettes, smear arcs and bright streaks on the weapon path.
3. **Recovery:** smooth follow-through; player recovery should be cancelable into dash, parry or follow-up when those abilities exist. Do not claim cancel is implemented before wiring the input and state transition.

Do not block movement during basic auto-attacks. Distinctive enemy telegraphs beat elaborate low-readability animation.

## Locomotion
- Stable world-space motion with responsive direction changes.
- Small squash/stretch and lean into turns; instant facing snap on a dash, even when the surrounding body recovers.
- Orient weapon aim toward actual targets; do not introduce aim lag that makes auto-attacking unreliable.

## Impact feel
- Light hits: **2–3 frames** of local combat hitstop at 60 Hz (~33–50 ms).
- Heavy finishers/parries: **5–7 frames** (~83–117 ms).
- Implement with a dedicated combat freeze clock; avoid freezing UI, score submission, or input polling.
- Keep screen shake directional and brief. Cap amplitude and decay; expose intensity settings/reduced-motion fallbacks.
- Celestial impacts: shards, crisp geometric glass, white and gold sparks.
- Infernal impacts: billowing smoke, angular embers and short-lived scorch marks on marble.
- Hybrid impacts: a single unified motif, e.g. white-gold geometric rings ruptured by molten-red seams. Do not simply overlay unrelated red and gold particle systems.

## Explicit render order (rear → front)
1. Ground stone, rifts, ambient lighting / distant gate.
2. Floor scorch decals and rubble shadows.
3. Ambient ash, dust, subtle background trails.
4. XP pickups, characters and other gameplay bodies.
5. Attack impact particles and player trails.
6. **Enemy danger telegraphs and hostile projectiles**: above all ambient effects, decals and trails.
7. HUD, boss health, pause and level-up overlays (DOM layer).

Danger overlays must never be occluded by decorative particles. Pick contrasting danger colors or outline/shape codes so celestial and infernal hazards are distinguishable without relying only on color.

## Environment motion
- Early: cracked cathedral marble with soot, drifting ash rising in diagonal white-gold shafts.
- Mid: slow orbiting stone slabs and broken gate arches with mild heat shimmer.
- Late: distort the geometry with floating chains, expanding rifts and a contrast of harsh sky against volcanic void.
- Match intensity to run depth but never overwhelm attack tells or hinder mobile performance.

## Implementation acceptance criteria
- Continuous diagonal and cardinal movement, stable after pause/resume and tab switching.
- Readable player attack in silhouette at actual phone viewport size.
- Enemy wind-up visible before damage; hostile projectile visibly distinguished from decor.
- Short, capped hitstop (no multi-second freeze or input lag), shake toggled or reduced in accessibility settings.
- Stable scoring and leaderboard with no timing exploits introduced by cosmetic hitstop.
- Test on desktop keyboard/mouse and mobile touch with perf monitoring.

## Versioning
This file is the design specification. A feature is **not** implemented just because it is specified here; update gameplay code and test it before marking implementation complete.
