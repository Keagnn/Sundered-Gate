# Sundered Gate — World Atlas & Old-World Interface

Status: implemented visual navigation pass. Gameplay remains browser-based.

## Guiding visual style
The website is intended to feel like an illustrated fantasy chronicle rather than a modern dashboard. Use traditional serif typography, aged parchment/bronze colors, cartographic motifs, restrained ornament, weathered stone, and typography integrated into the world. Avoid neon panels, generic modern cards, high-tech badges, glass dashboards, and excessive floating controls. Keep all links/buttons keyboard accessible and sufficient contrast.

## Map selection
- One original, illustrated world map (`public/realm-atlas.svg`) replaces a tiled map-card grid.
- Terrain includes forest clusters, mountain ridges, rivers, ruins, and muted Heaven/Hell regional colors.
- `public/maps.html` positions four accessible map location buttons, with an annotated description and chapter index.
- The Broken Threshold is the sole entry point to gameplay (`/play.html?map=broken-threshold`).
- The Ashen Wastes, The Gilded Bastion, and The Hollow Cathedral are sealed placeholders; clicking them explains their location but never starts gameplay.
- Mobile: map scrolls horizontally without crushing terrain and location lettering; a chapter-index control provides alternative access.
- Progression unlocks are not implemented; the locked state must never imply a working progression backend.

## Other page surfaces
- `public/index.html`: cinematic illustrated title scene, chapter-like menu, existing score and character panels.
- `public/classes.html`: old-world path selection with Warrior playable and two future classes sealed.
- `public/play.html`: game arena and mechanics unchanged, dark-fantasy overlays and UI using `public/antiquity.css`.
- `public/tome.css`: shared old-world navigation and actions; no external font or framework requests.
- Both new stylesheets are included within the static `public` directory, supported by the existing Node local server and Vercel output.

## Browser constraints
The experience must work from any modern desktop or mobile browser without a client installation. Avoid runtime texture downloads beyond normal browser assets, animation libraries that require plugin installation, and excessive heavy graphical effects. Keep a working gameplay entry path, keyboard/touch controls, score handling, and the menu music toggle.

## Future
Replace the original vector map art with more detailed high-resolution illustrated terrain only when it can be preserved as a downloadable static browser asset and the same semantic location controls can be kept on top. Implement real per-map gameplay environments and unlock rules as separate projects.
