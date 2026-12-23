# Sundered Gate development rules

- Browser performance is the highest priority, while preserving combat rules and readable attack telegraphs.
- Keep desktop and mobile web play install-free. Target smooth 60 FPS; cap visual detail and backing resolution before changing enemy count or gameplay.
- Pre-rasterize and reuse static and animated assets; cap caches and particle pools. Avoid per-entity canvas gradients, shadows, paths, and unnecessary off-screen rendering.
- Use spatial broad-phase queries for collision and targeting, then exact narrow-phase checks. Preserve hit order and damage.
- Do not introduce per-frame layouts, network calls, or synchronous persistence loops. Batch progress updates without losing rewards.
- Prefer bounded work and memory over visually expensive effects; maintain readable enemies, projectiles, loot, and hazard warnings.
- Keep procedural/art assets original and changes compatible with the existing Vercel deployment.

- Every permanent unlock must use the shared account-backed unlock catalog and authenticated save layer. Persist equipped skins, mastery, gold and realm progression to the account; local storage is only for guests, retry queues and temporary UI preferences.
