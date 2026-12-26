import {characterProgress} from './mastery-ledger.js?v=classCap20b';
// Gold prices follow the existing level gates: accessible starter skills,
// mid-tier build choices, and late-game unlocks. Signature skills remain
// class grants, not gold purchases.
export const abilities=[
 {id:'grave_mist',unlockClass:'necromancer',requiredLevel:4,name:'Grave Mist',icon:'☠',cost:125,description:'Every 8s, release a ghastly green field that follows you for 3.5s, slowing normal enemies by 30% and dealing 8 base damage every half second within 120 px. Bosses resist the slow.'},
 {id:'grasp_of_the_dead',unlockClass:'necromancer',requiredLevel:13,name:'Grasp of the Dead',icon:'⛓',cost:275,description:'Every 8s, glowing spectral vines erupt beneath a nearby enemy cluster for 85 base damage within 90 px, rooting normal enemies for 1.5s. Bosses take damage but cannot be rooted.'},
 {id:'raise_dead',classId:'necromancer',innate:true,name:'Raise Dead',icon:'☠',cost:0,description:'Start with one skeleton slot. Every 7s, summon one if below your active limit; no cast while full. Skeletons start with 65 HP and 18 damage per strike, gaining +3% base HP and +2% base damage per run level. Upgrades increase the maximum summons up to 20 or shorten the summoning cooldown to 2.5s.'},
 {id:'stormcaller',unlockClass:'sorcerer',requiredLevel:18,name:'Stormcaller',icon:'🌪',cost:500,description:'Summon a lightning-filled tornado that seeks enemies, damages and pushes them. Rare count upgrades summon up to six tornadoes per cast; upgrade damage and cooldown for all tornadoes.'},
 {id:'firebolt',unlockClass:'sorcerer',requiredLevel:4,name:'Fireball',icon:'🔥',cost:150,description:'Every 6 seconds, launch an explosive fireball that burns enemies for 30% additional impact damage over 3 seconds. Burns refresh but do not stack.'},
 {id:'arcane_orbs',unlockClass:'sorcerer',requiredLevel:10,name:'Arcane Orbs',icon:'◉',cost:300,description:'Two magical spheres deal 32 base damage on contact. After 3 Orb upgrades, every third contact triggers a nova. After 6, each orb explodes on contact and reforms after 1s. Upgrade damage, count (up to six), size, and rotation speed.'},
 {id:'arcane_beam',classId:'sorcerer',innate:true,name:'Arcane Beam',icon:'ϟ',cost:0,description:'Channel a damaging beam at the highest-health enemy in range for 1.5 seconds every 8 seconds.'},
 {id:'shrapnel_trap',unlockClass:'ranger',requiredLevel:12,name:'Shrapnel Trap',icon:'✥',cost:275,description:'Every 8s, throw a mechanical trap at a nearby enemy. After a short fuse, it releases steel shrapnel for 80 base damage within 105 px. Upgrade its damage, blast radius, and cooldown.'},
 {id:'arrowrain',unlockClass:'ranger',requiredLevel:5,name:'Arrow Rain',icon:'⇣',cost:150,description:'Rain arrows over a nearby enemy cluster.'},
 {id:'void_arrow',unlockClass:'ranger',requiredLevel:18,name:'Void Arrow',icon:'☄',cost:1000,description:'Fire a magic arrow that opens a black hole, pulling in enemies and dealing damage.'},
 {id:'whirlwind',classId:'warrior',innate:true,name:'Whirlwind',icon:'⟳',cost:0,description:'Automatic circular sword strikes.'},
 {id:'knockback',unlockClass:'warrior',requiredLevel:5,name:'Knockback',icon:'↔',cost:125,description:'Release a damaging circular shockwave every 5 seconds, pushing enemies away. Bosses resist most of the push.'},
 {id:'aegis',unlockClass:'warrior',requiredLevel:10,name:'Arcane Aegis',icon:'⛨',cost:250,description:'Periodic protective shield.'},
 {id:'rift',unlockClass:'warrior',requiredLevel:19,name:'Unbreakable Fury',icon:'⚔',cost:1000,description:'Enter Fury for 5s when enemies approach, then recover for 7s. Take 30% less health damage and empower basic attacks with 85 level-scaled bonus damage at most once every 0.35s. Warriors gain +50% melee reach, +60° cleave and powerful knockback; ranged classes empower the first projectile of a volley. Rare upgrades extend duration and improve damage reduction.'}
];

// Fixed class attacks replace selectable equipment. Keeping stable art IDs
// lets the existing character rigs render their normal weapons.
const fixedAttacks=Object.freeze({warrior:'warrior_sword',ranger:'ranger_bow',sorcerer:'sorcerer_staff',necromancer:'necromancer_scepter'});
export const classAttackId=id=>fixedAttacks[id]||fixedAttacks.warrior;
export const classSignatureSkill=id=>({warrior:'whirlwind',sorcerer:'arcane_beam'})[id]||null;
// Preserve old boss discoveries without doing a destructive database migration.
const legacySkills=Object.freeze({warrior_maul:'rift',ranger_void_bow:'void_arrow',energy_burst:'shrapnel_trap'});
export function normalizeSkillUnlocks(ids){
 return [...new Set((Array.isArray(ids)?ids:[]).filter(id=>typeof id==='string').map(id=>Object.hasOwn(legacySkills,id)?legacySkills[id]:id))];
}
export const hasSkillUnlock=(ids,id)=>normalizeSkillUnlocks(ids).includes(id);
export const sharedAbilities=abilities.filter(a=>!a.innate);
export function availableAbilityIds(unlocked,classOrLegacyAttack,legacyClass){
 const classId=legacyClass||Object.keys(fixedAttacks).find(id=>fixedAttacks[id]===classOrLegacyAttack)||({warrior_maul:'warrior',ranger_void_bow:'ranger'})[classOrLegacyAttack]||classOrLegacyAttack;
 const owned=normalizeSkillUnlocks(unlocked);
 return abilities.filter(a=>a.innate?a.classId===classId:owned.includes(a.id)).map(a=>a.id);
}

// Both the guest client and authoritative account purchase use this same requirement.
export function meetsAbilityRequirement(ability,ledger){
 return !ability.unlockClass||characterProgress(ledger,ability.unlockClass).level>=ability.requiredLevel;
}
