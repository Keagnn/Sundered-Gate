# Sundered Gate — Dark Fantasy Art Direction (v0.3)

## Goal
An original, moody, grounded and eerie gothic-fantasy look. Emphasize weathered stone, monumental ruined architecture, wet rubble, distant infernal heat, slow smoke, and selective divine light. Avoid cartoon styling, flat neon shapes, oversaturated cyan/purple, glossy sci-fi panels, and fake illustrated buttons.

## Mood and hierarchy
- 80–90% of the space should read as dark earth, fog and old iron. Use small highlights as points of meaning rather than bathing the whole screen in color.
- **Heaven:** severe white-gold shafts through cathedral ruins and weathered statues. Cold, aloof, not benevolent.
- **Hell:** volcanic fissures, aged crimson fire, soot and sparks. Violent, not playful.
- **The fracture:** a physically broken gate dividing both sides, with smoke and rubble connecting them.
- **Player UI:** bone/off-white type, aged brass trim, dark hammered metal, restrained blood-red Play highlight.

## Current assets
- `public/sundered-gate-cinematic.webp`: original generated background, lightweight WebP, suitable for desktop and phone crop. The controls and title remain real HTML and CSS.
- `public/home.css`: world shade, accessible navigation buttons, headline, fractured-halo motif and responsive panels.
- `public/styles.css`, `public/game.js`: initial color and stone-arena passes. Gameplay mechanics unchanged.

## Performance, accessibility and future direction
- WebP under 150 KB; subtle slow transforms only, respects `prefers-reduced-motion`.
- Maintain foreground readability over artwork and visible focus outlines.
- Keep danger telegraphs and projectiles visually dominant.
- Next: replace temporary canvas geometric hero/enemies with readable hand-painted, high-resolution top-down dark-fantasy sprites or rigged 2D assets, and test 60 FPS targets on real phones and desktops.
- Do not represent this concept pass as a finished Diablo-grade 3D game.
