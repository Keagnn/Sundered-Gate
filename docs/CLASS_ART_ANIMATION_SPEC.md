# Sundered Gate — Class Art & Animation Specification
**Status:** Approved visual direction / implementation blueprint  
**Version:** 1.0 · 2026-12-22  
**Classes:** Warrior · Ranger · Sorcerer  
**Platform:** Browser (desktop and mobile), HTML Canvas  
**Scope:** Designs and technical targets, **not** a claim that final art, animations or classes are implemented.

## 1. Creative north star
Sundered Gate is a grounded, cinematic dark-fantasy action roguelite. Its characters should look like **3D-rendered fantasy figures presented as beautiful, performant 2D sprites**. Avoid pixel-art/8-bit aesthetics, childish cartoon proportions, flat geometry, toy-like glossy materials and generic neon sci-fi. Aim for stylized realism: convincing forms, believable armor/cloth, subtle surface wear, strong directional lighting, and legible silhouettes.

Keep the art in the existing lore: fractured Heaven (severe white-gold, marble, brass), Hell (embers, crimson, charred iron), and the neutral Exile (dark iron, weathered cloth and the broken Gate sigil). Neither realm is simply good.

**Camera:** fixed three-quarter top-down gameplay view, matching existing arena perspective; preserve character orientation and lighting through a complete animation set. **Proportions:** adult and realistic, not chibi; distinct weapon and body silhouettes. **Composition:** feet anchor consistently to the ground, weapons never disappear into the torso, every facing reads at mobile size.

### Production quality bar
- Inspect actual sprites at in-game scale (~70–110 screen pixels tall; size is a target, not a hardcoded zoom).
- Detail should enhance large material shapes; don't depend on tiny buckles, runes or facial details.
- Bake soft material shading into sprites; use one coherent top-left key light plus subtle rim lighting. Reserve the brightest effects for gameplay feedback.
- Transparent sprites over the existing animated arena, with separate soft ground shadows and combat VFX.
- Avoid haloing/fringing around transparent edges. Do not bake a solid background or large effects into locomotion frames.
- No copyrighted character likenesses, borrowed commercial-game sprites or unlicensed assets.

## 2. Class lineup

| | Warrior | Ranger | Sorcerer |
| --- | --- | --- | --- |
| Core fantasy | Ironclad, battered frontline exile | Hooded survival hunter | Forbidden breach-channeling caster |
| Silhouette | Broad shoulders, greatsword, weighted cloak | Lean agile frame, distinct bow, hood/quiver | Vertical staff, flowing split robes, arcane focus |
| Materials | Dark iron, worn leather, crimson tabard, dull brass | Weathered leather, charcoal cloth, subdued brass | Soot-black robe, weathered metal, bone and bronze seals |
| Accent / VFX | Ember-gold strike and steel sparks | Pale silver-teal arrow trail | Violet power with restrained white-gold/ember convergence |
| Starting identity | Melee cleave, durable | Long-range precise bow, mobile | Magical blasts, high area damage, fragile |
| Signature | Whirlwind | Volley | Rift Nova |

**Shared character language:** a small fractured-Gate emblem on all three, visibly repaired/repurposed gear, asymmetrical battle wear, realistic anatomy, no pure angel or demon faction uniforms.

### Warrior art brief
- Heavy, plausible iron pauldrons and torso armor; torn crimson tabard and short, readable cape.
- Weathered two-handed relic sword with a thin ember fissure, not an oversized cartoon prop.
- Pose: low center of gravity, wide planted stance; shoulder lead during swings.
- Combat cues: 3-stage anticipation → active cleave → recovery; steel sparks and warm arc, compact impact VFX.
- Avoid: cartoonishly massive chest/weapon, bright red full-body glow, stiff weapon rotation without body follow-through.

### Ranger art brief
- Fitted layered leather protection, practical hood, asymmetrical bracers, quiver and recurved rune-bound bow.
- The bow and string-hand silhouette should separate cleanly from the torso in every firing direction.
- Pose: poised and alert, quick footwork, controlled draw/release and cloak lag.
- Combat cues: rapid shot with unmistakable release frame; slim arrows and minimal pale trails.
- Avoid: completely hidden face, a muddy all-black cloak, too many glow effects or a gun-like firing pose.

### Sorcerer art brief
- Long divided robes that do not obscure foot contact; bone-and-brass seals; staff with a single broken-Gate focus.
- Pose: upright but grounded, controlled staff manipulation and expressive off-hand casting.
- Combat cues: build-up at staff/hand → clear release → brief resonance; separate spell effects and ground rune decals.
- Energy: violet is a controlled accent; mix white-gold geometry with infernal fissures only for hybrid powers.
- Avoid: constant blinding aura, levitation that makes ground position ambiguous, entire figure covered by VFX.

## 3. Proposed initial class gameplay values (balancing placeholders)

| Stat | Warrior | Ranger | Sorcerer |
| --- | ---: | ---: | ---: |
| Max HP | 150 | 100 | 80 |
| Movement multiplier vs baseline | 0.95 | 1.15 | 1.00 |
| Basic attack | 110° close-range cleave | Fast auto-targeted arrows | Medium-range arcane bolts with splash |
| Reach | 95 world units | 500 world units | 390 world units |
| Cooldown starting target | 0.65 s | 0.35 s | 0.60 s |
| Skill | Whirlwind: circular strike/knockback | Volley: spread arrows | Rift Nova: radial burst |
| Skill cooldown prototype | 12 s | 10 s | 14 s |

These are **starting hypotheses** for playtesting. Do not assume they are balanced or implemented. Normal movement remains responsive during auto-attacks; class skills require a deliberate input (e.g. Space / on-screen button). A dodge/dash can be added as its own shared action after basics are reliable. Preserve the existing run/score APIs while switching class configuration.

## 4. Animation requirements

All three classes share the same state identifiers and facing convention so the engine can swap assets without special cases.

**Directions:** N, NE, E, SE, S, SW, W, NW (eight true rendered directions). Mirror only if a reviewed asset proves symmetrical: bow draw, staff hands and weapon placement usually require unique renders. All animations use consistent **ground-contact origin**, camera, sprite pixel dimensions, lighting and costume.

| State | Target frames | Target playback | Priority | Notes |
| --- | ---: | --- | --- | --- |
| idle | 8 | 8–12 fps loop | P0 | Breathing, subdued cloth secondary movement |
| run | 8–10 | 12–16 fps loop | P0 | Foot contact, coherent motion in all directions |
| attack | 8–12 | clip-driven / ~0.35–0.75 s | P0 | Clear anticipation, hit/release marker, recovery |
| hurt | 4–6 | ~0.25–0.4 s once | P0 | Brief recoil; don't suppress damage feedback |
| death | 8–12 | ~0.7–1.1 s once | P0 | Distinct settle pose; stay on final frame |
| skill | 10–14 | ~0.6–1 s once | P1 | Separate ability animation and VFX |
| dash | 6–8 | ~0.2–0.35 s once | P1 | Dash direction controls facing |
| spawn | 8–12 | ~0.7–1 s once | P2 | Intro only; not essential to playable slice |

**First production slice:** Warrior idle/run/attack/hurt/death, with 8 directions, before creating matching libraries for Ranger and Sorcerer. If workload proves too high, prototype with 4 directions but do not declare the eight-direction quality target complete.

### Timing and event rules
- Movement is controlled by simulation, not baked sprite displacement (in-place loops). All frames keep the feet anchored to the same world point.
- Animation time advances using `dt`, not per-browser-frame assumptions. Fixed-step combat determines when damage occurs.
- An animation may emit named events (e.g. `attack_hit`, `arrow_release`, `spell_release`, `footstep_left`) at authored frame indices; damage must **never** be calculated from visual overlap with sprite pixels.
- For basic auto-attacks, visual aiming/facing targets the attack's chosen enemy and can differ from travel direction.
- Character must remain moveable during the attack animation; hit/death and special casts can temporarily override animation based on explicit state priority.
- Attack windup / active / recovery must respect `docs/ANIMATION_AND_COMBAT.md`; do not allow animation speed to silently change actual damage rate.
- Switching states preserves direction and stops one-shot clips from looping accidentally.
- On pause / tab hide, avoid oversized time steps or runaway animation; on death, freeze pose after a complete death clip.

## 5. Sprite and asset pipeline

**Preferred source workflow:** design one approved high-resolution character turnaround per class; generate or render an actual consistent 3D model/rig with matching materials and animation, then export orthographic transparent frames for each direction/state. A single pretty AI image is a **concept**, not an animation-ready consistent sprite sheet. If using generated references, enforce consistency through model/rig or manual retouching before export.

**Authoring targets** (adjust after phone-size tests):
- Master frame: 256 × 256 RGBA pixels, transparent; larger bounding boxes (e.g. 384 × 384) for greatsword/extended casts if needed.
- On-screen character height: ~70–110 CSS px at intended gameplay zoom; consistent with player collision circle independent of art.
- Anchor: ground center near feet; record actual per-class anchor if long garments or weapon need it.
- Export: packed atlases in lossless WebP or PNG with metadata; test WebP alpha and sharp edges across browsers.
- Pack into multiple atlases rather than forcing every class/animation into one enormous texture. Aim for max 2048 × 2048 atlas per sheet for wider mobile compatibility; split state/direction sheets as needed.
- Atlas metadata records `frameRect`, `durationMs`, `anchor`, `events`, and `direction` per clip; provide explicit file manifest.
- Cache image assets via a loader; only load the selected class and any enemies needed for a scene. Show a graceful fallback/error if an atlas fails.
- Preload the selected class's idle/run/attack; lazily load secondary state art as practical without displaying missing frames.
- Animate VFX and ground shadows independently; do not bake them into idle/run frames.
- Keep meaningful source files (models/rigs, textures, animation files, source sheets) outside the `public/` deployment folder where feasible; commit or version appropriately based on size/licensing.

**Proposed repository structure**
```text
public/assets/characters/
  warrior/{manifest.json,base-0.webp,combat-0.webp}
  ranger/{manifest.json,base-0.webp,combat-0.webp}
  sorcerer/{manifest.json,base-0.webp,combat-0.webp}
public/assets/vfx/
public/assets/enemies/
public/js/animation/          # renderer, state controller, sprite loader (future)
docs/CLASS_ART_ANIMATION_SPEC.md
```

Manifest schema sketch (not an existing implementation):
```json
{
  "classId": "warrior",
  "frameSize": [256, 256],
  "anchor": [128, 216],
  "atlases": ["base-0.webp", "combat-0.webp"],
  "clips": {
    "idle_S": {"frames": [0,1,2,3,4,5,6,7], "fps": 10, "loop": true},
    "attack_S": {"frames": [8,9,10,11,12,13,14,15], "fps": 14, "loop": false, "events": [{"frame": 11, "name": "attack_hit"}]}
  }
}
```
Production metadata must identify **which atlas** each frame belongs to and the actual packed rectangles; the example is deliberately minimal.

## 6. Canvas integration design
- `classDefinitions`: data only — stats, weapon profile, skills, presentation references.
- `spriteLoader`: handles image/manifest loading, cache and meaningful error handling.
- `animationController`: state + facing + elapsed clip time; emits display frame and named events.
- `combatSystem`: authoritative attacks/hitboxes/projectiles, target selection, cooldowns and damage.
- `effectsSystem`: standalone particles, weapon arcs, spell circles, impacts; has mobile caps.
- `renderer`: world-space positioning, sort by feet/world y as needed, and render in the layer order documented by `ANIMATION_AND_COMBAT.md`.
- `classSelection`: selected class stored in localStorage for convenience; validated against an allowlist on load. Pass class to game state at start of run rather than trusting arbitrary URL parameters for stats.
- Future map/class unlocks require a dedicated progression model; the map-selection locks are presently presentation-only.

**Rendering priority:** arena → shadows/decals → XP and entities → non-hostile effects → attacks/danger telegraphs/projectiles → HUD. Danger telegraphs always remain visible. Preserve accessible mobile controls, keyboard play and pause behavior.

## 7. Character selection UX
The intended user journey: **Main Menu → Choose Class → Choose Map → Start Run**. The class-selection page shows three real visual previews (animated idle after assets exist), short play-style summary, weapon, skill, and clear Choose button. Selected class is saved on the current browser and can be changed between runs. Never gate a starter class or imply cross-device persistence without a backend.

As a temporary step, a text/illustration class-selection UI can precede final sprites, but the game must correctly use the selected class's stats/attacks before being called a working class system.

## 8. Quality assurance and acceptance criteria
- Three classes remain clearly distinguishable at phone gameplay size when viewed without UI labels.
- No flicker, sliding feet, rotated flat 2D character illusions, frame jumps, atlas seams or transparent fringes.
- Eight facing directions are visually accurate; arrows spawn from bow, sword sweep from weapon, spells from staff/hand.
- Attacks are responsive; hit timing lines up with damage/VFX and remains correct at changing frame rates.
- No animation causes collision or player position to jitter. Controls work during attacks.
- All three classes can finish and restart a run without breaking score submission, paused state, upgrades or touch controls.
- Stable target 60 FPS on capable desktop/mobile, measured under crowded combat rather than idle alone; reduce cosmetic effect density first.
- Check at least one small mobile viewport, desktop browser, and reduced-motion preference. All touch-target controls are large enough to activate reliably.
- Ensure character/projectile silhouettes contrast both the light Heaven and dark Hell environments.
- Test a 30-minute run for memory growth, loaded texture leaks, and animation correctness.

## 9. Milestones and definition of done
1. **Art lock:** approve three full-color character references, rear/side/front 8-direction turnarounds and in-game-size crops. *Done when silhouettes/materials match this spec.*
2. **Warrior vertical slice:** finalized Warrior render/model, five P0 animation families, 8 facings, functional animated renderer and melee cleave. *Done when playable in a real browser, not only in a preview.*
3. **Ranger:** own rig/animations + bow firing from the correct muzzle/hand position, fast movement, Volley.
4. **Sorcerer:** own rig/animations + correct cast origins, readable AoE and Rift Nova.
5. **Class selection:** fully connected menu flow, saved choice, actual class stats and abilities in the arena.
6. **Enemy polish:** first demon rusher and celestial ranged enemy rendered/animated with enemy attack telegraphs; class balance pass.
7. **Release validation:** browser/mobile regression, performance check, leaderboard integrity, Vercel deployment verification.

**Out of scope for this initial class art pass:** complex armor customization, multiplayer, class-locked map unlocks, full progression economy, final boss roster and HD cinematics. These should not delay a fun and polished first arena.

## 10. Immediate next action
Create the **Warrior art benchmark**: front-three-quarter, side, rear reference and an in-game 96-pixel-tall sample, then agree on lighting, camera, proportions, weapon mass and material finish before ordering dozens of animation sheets. After approval, build the animation controller against the Warrior frames and use the same pipeline for Ranger and Sorcerer.

### Related project specifications
- [Art direction](ART_DIRECTION.md)
- [Animation and combat standard](ANIMATION_AND_COMBAT.md)
- [World and gameplay direction](GAME_DESIGN.md)
