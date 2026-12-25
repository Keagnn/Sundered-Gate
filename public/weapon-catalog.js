// Stable weapon IDs; the default entries represent existing combat, not new mechanics.
export const weapons=Object.freeze([
 {id:'warrior_sword',classId:'warrior',name:'Iron Greatsword',attack:'Basic Slash',description:'Sweeping melee strikes with the Warrior’s existing sword.',rarity:'common',starter:true,skills:['whirlwind']},
 {id:'ranger_bow',classId:'ranger',name:'Hunter’s Bow',attack:'Bow Shot',description:'The Ranger’s existing ranged arrow attack.',rarity:'common',starter:true},
 {id:'sorcerer_staff',classId:'sorcerer',name:'Arcane Staff',attack:'Arcane Bolt',description:'The Sorcerer’s existing magic attack.',rarity:'common',starter:true,skills:['arcane_beam']}
 ,{id:'necromancer_scepter',classId:'necromancer',name:'Grave Sceptre',attack:'Ghost Crescent',description:'A piercing green spectral crescent. Raise Dead summons skeletons to fight alongside you.',rarity:'common',starter:true,skills:['raise_dead']}
 ,{id:'warrior_maul',classId:'warrior',name:'Hellforged Maul',rarity:'legendary',bossDrop:true,minBossIndex:2,attack:'Molten Smash',description:'A massive molten iron hammer. Slow, wide, heavy strikes.',skills:['rift']}
,{id:'ranger_void_bow',classId:'ranger',name:'Void Bow',rarity:'legendary',bossDrop:true,minBossIndex:2,attack:'Void Shot',description:'An obsidian bow infused with violet energy. Stronger arrows and extended reach.',skills:['void_arrow']}
].map(Object.freeze));
export const weaponsForClass=id=>weapons.filter(w=>w.classId===id);
export const defaultWeapon=id=>weaponsForClass(id).find(w=>w.starter)||null;

// Only non-starter weapons explicitly enabled for boss loot can be discovered.
// Empty rarity pools yield no drop; their probability is never redistributed.
export const bossWeaponRates=Object.freeze({rare:.04,epic:.02,legendary:.01});
export function bossWeaponLoot(enemy,ownedIds=[],rng=Math.random,classId){
 if(!enemy?.boss||!classId)return null;
 const roll=rng();let threshold=0;
 for(const [rarity,chance] of Object.entries(bossWeaponRates)){
  threshold+=chance;
  if(roll>=threshold)continue;
  const pool=weapons.filter(w=>w.classId===classId&&!w.starter&&w.bossDrop===true&&w.rarity===rarity&&!ownedIds.includes(w.id)&&(w.minBossIndex||1)<=(enemy.bossIndex||1));
  return pool.length?pool[Math.floor(rng()*pool.length)]:null;
 }
 return null;
}
