# Passive and ability balance audit — December 24, 2026

## Design goals
- Preserve the fantasy of becoming overwhelmingly powerful in late/endless runs. Do not cap or penalize damage combinations just for being strong.
- Make every card describe its real capped gain, never a fictional rarity increase or 0-stat gain.
- Guard browser performance with existing bounded projectile, particle and enemy pools and sensible limits on concurrent effects, radii and rates.

## Changes
| Area | Rule |
| --- | --- |
| Basic damage | +8% common for every class; base damage cap raised to 1 billion. Abilities never inherit basic weapon damage. |
| Ability damage | Each ability scales from its own base, +2% per run level after level 1, and Sorcerer Spell Amplification mastery where applicable. Shield/armored resistance is consistent; damage caps raised to 1 billion. |
| Warrior reach | Extended Blade +6 px common (was +3), cap 500 px (was 170). Wide Cleave can attain full 360-degree coverage. Maul respects shared reach cap. |
| Projectiles | Full damage retained for Split Shot and piercing. Maximum 12 arrows, 16 enemies per projectile, 1500 px range. Existing active projectile cap (512), spawn reservation and adaptive FPS guard remain. |
| Area and utility | Larger practical radius, spin speed, movement and pickup limits. Keep conservative caps for expensive overlapping effects, including 3 simultaneous tornadoes and the existing rift render cap. |
| Void Arrow | New damage and cooldown upgrade cards; impact and pulse damage scale together. |
| Vital Core | Max HP increases by advertised amount and fills the newly added HP capacity. Existing missing HP is not healed. |
| Aegis/Beam | Full uptime is attainable. Duration cards stop when the existing duration already equals/exceeds the interval. Aegis can refill every 1.5 seconds; Beam cannot shorten cooldown below channel duration. |
| Fixed-count upgrades | Add exactly one, always Common instead of advertising a meaningless higher rarity. |
| Mastery | New spending stops at enlarged effective caps: base sword reach 400 ranks, base bow reach 580, bolt reach 590, pickup range 617. Existing paid ranks are preserved. |
| Stormcaller | Available through shared unlock catalog for all three classes after purchase. Shared wind/thunder behavior and audio levels are unchanged. |
| Presentation | New active skill cards show NEW SKILL, no rarity. Crimson skill palette; passive rarity and detail colors stay coordinated. |

## Validation
The audit tests every passive at every rarity, representative near-cap states, mastery spending, combat scaling, and new skill/rarity card DOM structure. Numeric limits are initial safety targets, not measured guarantees across devices. Benchmark high-wave desktop/mobile play before declaring the game fully balanced.
