# Boss familiars — shared design rules

A familiar is a small, recognizable version of a defeated mega boss. The current familiar is the Mini Iron Warden (Demon Engine). Preserve existing account discoveries and equipped choices when upgrading the system.

## Shared behavior for future familiars
- Follow the player at a comfortable trailing distance (default 72 world pixels), with lateral variation, delayed heading changes, smooth acceleration/deceleration and walk animation driven by distance travelled. Do not copy the player's direction or speed instantly. Catch up when the player moves quickly, and safely reposition on an arena transition.
- Actively pursue living, vulnerable enemies near the player (default 260 px), respecting a leash. Attack from the weapon's effective reach rather than requiring body contact; no endless pursuit of distant enemies. Respect boss invulnerability and normal enemy damage resistance.
- Seek nearby XP and gold (default loot leash 210 px), including between attacks, and collect pickups along the combat route (default pickup radius 36 px). Use the player's existing reward pipeline exactly once, with normal XP bonuses and gold persistence. Never auto-claim boss chests, elite chests or weapon drops.
- Use attack anticipation, a timed impact, and follow-through/recovery. The visual and hit should match. Smooth turns; keep legs and equipment articulated and reuse bounded pre-rendered pose caches for browser performance.
- All pets use the same companion movement and collection implementation. Boss-specific catalog entries supply the attack pattern, art, stats and drop identity; introduce special attacks deliberately rather than changing every familiar's core behavior.
- Remain usable with all classes on desktop and mobile. Allow no-save developer previews.

## Mini Iron Warden
The existing guardian chest keeps its 3% drop chance and historical saved reward ID. The pet has a flaming sword, 32 base damage scaled by +2% per run level, 0.9 s attack interval, and 46 px sword reach beyond the enemy's collision radius. Its basic strike winds up, hits in the middle of the swing, then recovers. Future boss familiar odds are separate design decisions.
