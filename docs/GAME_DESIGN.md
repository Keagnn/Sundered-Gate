# Sundered Gate — World & Gameplay Direction

## Title and meaning
**Sundered** means violently split apart. **The Gate** is the ancient border that once separated Heaven and Hell. Its fracture exposes a war-torn threshold where both realms bleed into one another. Each run pushes farther across the fault line.

## Genre
Fast, auto-attacking browser action roguelite for mobile and desktop. The character moves around the arena; the equipped attack automatically selects and strikes enemies. Runs involve enemy waves, upgrades, bosses, death, and a new attempt.

## Point of view
You are **the Exile**, an outcast claimed by neither side. Angels and demons are rival dangerous forces, not a simple good-versus-evil dichotomy. Salvage relics, blessings, and curses from both.

## Visual language
| Celestial | Infernal | Fracture / neutral |
| --- | --- | --- |
| Cold, blinding, severe | Brutal, smoky, volatile | Broken cathedral, cracked gate |
| White-gold light | Deep crimson | Floating marble slabs |
| Marble and brass | Charred iron and slag | Rusted chains and broken halos |
| Sharp geometric silhouettes | Ember fissures, ash | A shifting border beneath your feet |

Avoid muddy, overly detailed gothic art. Favor bold silhouettes, high-contrast projectile shapes, readable danger areas, and crisp gameplay layers.

## Run loop
Move → auto-cast → defeat hostile angels and demons → gather essence → select upgrades → survive breaches and bosses → submit score → attempt another run.

An always-visible **public global leaderboard** is a first-class feature. It requires a deployed server, shared database, score validation, and abuse resistance; a local demo is not a public leaderboard.

## Power language
- **Celestial boons:** precise, rigid, controlled power with meaningful restrictions.
- **Infernal curses:** forceful, explosive, risky power with volatility.
- **Relics of the Breach:** displaced fragments that bend both traditions.
- **Convergence:** meaningful Celestial + Infernal combinations should yield unique hybrid mechanics *and* shared VFX. Example: white-gold rings split by molten-red seams.

## Initial playable slice
- Exile starter character and a readable automatic ranged attack.
- **Broken Threshold** arena: cracked marble, ash, gilded ruins, glowing fissures.
- Demonic rushers and celestial ranged attackers with clearly distinct threats.
- Level-ups with celestial/infernal/relic choices and a first hybrid convergence.
- Boss with longer unmistakable wind-ups.
- Public board visible from first page load, once hosted with database support.

## Open creative decisions
Character identity, exact weapon roster, run duration, meta-progression, final art assets and audio remain open. Keep code/data modular so these decisions do not block the foundation.
