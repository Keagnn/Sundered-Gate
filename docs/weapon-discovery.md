# Boss weapon discovery foundation

Weapons are never purchased. Only boss kills are eligible for weapon loot; regular enemies, elites and chests are excluded.

Base rarity roll per boss: rare 4%, epic 2%, legendary 1%, no weapon 93%. Common weapons are starters; uncommon weapons are not in the loot table. Empty or already-owned rarity pools produce no weapon. No probability redistribution. Future weapons may specify minBossIndex to gate later bosses. Later-boss rarity boosts are not implemented.

The catalog currently contains only common starter weapons. Initial target is approximately three weapons per class. To add a designed weapon, define a stable ID, classId, rarity, bossDrop: true, and optional minBossIndex. Do not enable bossDrop until combat, art and persistence are ready.

bossWeaponLoot(enemy, ownedIds, rng) is a pure eligibility and selection function. It intentionally is not called by live combat yet: no discoverable weapons exist and account-authoritative collection is not implemented. Before enabling live drops, wire the boss death path to a pickup, implement account-backed idempotent discovery and equipment selection, exclude developer runs, and validate weapon/class compatibility at run start. No gold purchase path should be added. Existing starter combat and progression remain unchanged.
