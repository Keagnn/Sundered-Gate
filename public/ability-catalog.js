import {characterProgress} from './mastery-ledger.js';
export const abilities=[
 {id:'stormcaller',unlockClass:'sorcerer',requiredLevel:12,name:'Stormcaller',rarity:'Rare',cost:400,description:'Summon a lightning-filled tornado that seeks enemies, damages and pushes them. Upgrade to summon up to three tornadoes.'},
 {id:'firebolt',unlockClass:'sorcerer',requiredLevel:2,name:'Fireball',rarity:'Uncommon',cost:300,description:'Every 6 seconds, launch a fireball that explodes on impact, damaging nearby enemies.'},
 {id:'arcane_orbs',unlockClass:'sorcerer',requiredLevel:5,name:'Arcane Orbs',rarity:'Rare',cost:400,description:'Orbiting magical spheres damage enemies on contact. After 5 Orb upgrades, they explode and regenerate.'},
 {id:'arcane_beam',classId:'sorcerer',weaponId:'sorcerer_staff',name:'Arcane Beam',rarity:'Uncommon',cost:0,description:'Channel a damaging beam at the highest-health enemy in range for 1.5 seconds every 8 seconds.'},
 {id:'energy_burst',unlockClass:'ranger',requiredLevel:5,name:'Energy Burst',rarity:'Rare',cost:400,description:'Release a circular surge of energy from your feet every 6 seconds, damaging nearby enemies.'},
 {id:'arrowrain',unlockClass:'ranger',requiredLevel:2,name:'Arrow Rain',rarity:'Uncommon',cost:250,description:'Rain arrows over a nearby enemy cluster.'},
 {id:'void_arrow',classId:'ranger',weaponId:'ranger_void_bow',name:'Void Arrow',rarity:'Legendary',cost:1000,description:'Fire a magic arrow that opens a black hole, pulling in enemies and dealing damage.'},
 {id:'whirlwind',classId:'warrior',weaponId:'warrior_sword',name:'Whirlwind',rarity:'Uncommon',cost:250,description:'Automatic circular sword strikes.'},
 {id:'knockback',unlockClass:'warrior',requiredLevel:2,name:'Knockback',rarity:'Uncommon',cost:250,description:'Release a damaging circular shockwave every 5 seconds, pushing enemies away. Bosses resist most of the push.'},
 {id:'aegis',unlockClass:'warrior',requiredLevel:5,name:'Arcane Aegis',rarity:'Uncommon',cost:350,description:'Periodic protective shield.'},
 {id:'rift',classId:'warrior',weaponId:'warrior_maul',name:'Hellfire Rift',rarity:'Legendary',cost:1000,description:'Overhead ground smash and molten shockwave.'}
];

// Purchased powers are account-wide; equipment skills are granted only by the equipped weapon.
export const sharedAbilities=abilities.filter(a=>!a.weaponId);
export function availableAbilityIds(unlocked,weaponId){
 return abilities.filter(a=>a.weaponId?a.weaponId===weaponId:unlocked.includes(a.id)).map(a=>a.id);
}

// Both the guest client and authoritative account purchase use this same requirement.
export function meetsAbilityRequirement(ability,ledger){
 return !ability.unlockClass||characterProgress(ledger,ability.unlockClass).level>=ability.requiredLevel;
}
