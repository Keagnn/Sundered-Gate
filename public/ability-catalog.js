import {characterProgress} from './mastery-ledger.js?v=classCap20b';
import {weapons} from './weapon-catalog.js';
// Gold prices follow the existing level gates: accessible starter skills,
// mid-tier build choices, and a premium level-18 unlock. Weapon and innate
// skills remain equipment/class grants, not gold purchases.
export const abilities=[
 {id:'grave_mist',unlockClass:'necromancer',requiredLevel:4,name:'Grave Mist',icon:'☠',cost:125,description:'Every 8s, release a ghastly green field that follows you for 3.5s, slowing normal enemies by 30% and dealing 8 base damage every half second within 120 px. Bosses resist the slow.'},
 {id:'grasp_of_the_dead',unlockClass:'necromancer',requiredLevel:13,name:'Grasp of the Dead',icon:'⛓',cost:275,description:'Every 8s, glowing spectral vines erupt beneath a nearby enemy cluster for 85 base damage within 90 px, rooting normal enemies for 1.5s. Bosses take damage but cannot be rooted.'},
 {id:'raise_dead',classId:'necromancer',innate:true,name:'Raise Dead',icon:'☠',cost:0,description:'Start with one skeleton slot. Every 7s, summon one if below your active limit; no cast while full. Skeletons start with 65 HP and 18 damage per strike, gaining +3% base HP and +2% base damage per run level. Upgrades increase the maximum summons up to 20 or shorten the summoning cooldown to 2.5s.'},
 {id:'stormcaller',unlockClass:'sorcerer',requiredLevel:18,name:'Stormcaller',icon:'🌪',cost:500,description:'Summon a lightning-filled tornado that seeks enemies, damages and pushes them. Upgrade to summon up to three tornadoes.'},
 {id:'firebolt',unlockClass:'sorcerer',requiredLevel:4,name:'Fireball',icon:'🔥',cost:150,description:'Every 6 seconds, launch an explosive fireball that burns enemies for 30% additional impact damage over 3 seconds. Burns refresh but do not stack.'},
 {id:'arcane_orbs',unlockClass:'sorcerer',requiredLevel:10,name:'Arcane Orbs',icon:'◉',cost:300,description:'Two magical spheres deal 32 base damage on contact. After 3 Orb upgrades, every third contact triggers a nova. After 6, each orb explodes on contact and reforms after 1s. Upgrade damage, count (up to six), size, and rotation speed.'},
 {id:'arcane_beam',classId:'sorcerer',weaponId:'sorcerer_staff',name:'Arcane Beam',icon:'ϟ',cost:0,description:'Channel a damaging beam at the highest-health enemy in range for 1.5 seconds every 8 seconds.'},
 {id:'energy_burst',unlockClass:'ranger',requiredLevel:12,name:'Energy Burst',icon:'✺',cost:275,description:'Release a circular surge of energy from your feet every 6 seconds, damaging nearby enemies.'},
 {id:'arrowrain',unlockClass:'ranger',requiredLevel:4,name:'Arrow Rain',icon:'⇣',cost:150,description:'Rain arrows over a nearby enemy cluster.'},
 {id:'void_arrow',classId:'ranger',weaponId:'ranger_void_bow',name:'Void Arrow',icon:'☄',cost:1000,description:'Fire a magic arrow that opens a black hole, pulling in enemies and dealing damage.'},
 {id:'whirlwind',classId:'warrior',weaponId:'warrior_sword',name:'Whirlwind',icon:'⟳',cost:250,description:'Automatic circular sword strikes.'},
 {id:'knockback',unlockClass:'warrior',requiredLevel:5,name:'Knockback',icon:'↔',cost:125,description:'Release a damaging circular shockwave every 5 seconds, pushing enemies away. Bosses resist most of the push.'},
 {id:'aegis',unlockClass:'warrior',requiredLevel:15,name:'Arcane Aegis',icon:'⛨',cost:250,description:'Periodic protective shield.'},
 {id:'rift',classId:'warrior',weaponId:'warrior_maul',name:'Hellfire Rift',icon:'♨',cost:1000,description:'Overhead ground smash and molten shockwave.'}
];

// Purchased powers are account-wide; innate skills belong to a class, and equipment skills belong to the equipped weapon.
export const sharedAbilities=abilities.filter(a=>!a.weaponId&&!a.innate);
export function availableAbilityIds(unlocked,weaponId,classId=weapons.find(w=>w.id===weaponId)?.classId){
 return abilities.filter(a=>a.innate?a.classId===classId:a.weaponId?a.weaponId===weaponId:unlocked.includes(a.id)).map(a=>a.id);
}

// Both the guest client and authoritative account purchase use this same requirement.
export function meetsAbilityRequirement(ability,ledger){
 return !ability.unlockClass||characterProgress(ledger,ability.unlockClass).level>=ability.requiredLevel;
}
