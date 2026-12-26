import {globalSkills,classSkills,rangerSkills,sorcererSkills,necromancerSkills,skillGroup,classXp,addMastery,availablePoints,masteryRankCap,masteryUsefulRankCap} from './mastery-ledger.js?v=relicDuration1';
export {globalSkills,classSkills,rangerSkills,sorcererSkills,necromancerSkills,skillGroup};
import {getAccount,progressBlocked,cloudMastery,earnCloudMastery,spendCloudMastery} from './progression.js';
export const trees={warrior:[
{id:'damage',name:'Strength',description:'+3% basic sword damage per rank'},
{id:'haste',name:'Quick Strikes',description:'+2% base attack frequency per rank'},
{id:'health',name:'Vitality',description:'+1 maximum health per rank'},
{id:'armor',name:'Iron Skin',description:'Incoming damage divided by 1 + 0.02 × rank'},
{id:'pickup',name:'Attraction',description:'+2% of base pickup range per rank (max 1200 px)'},
{id:'xp',name:'Wisdom',description:'+1% experience gained per rank'},
{id:'relicDuration',name:'Relic Attunement',description:'+2% duration of temporary item effects per rank (max 100 ranks). Does not affect instant healing or loot collection.'},
{id:'heal',name:'Recovery',description:'+1 HP healed on level-up per rank'}
,{id:'reach',name:'Sword Mastery',description:'+1 px base sword reach per rank (max 500 px)'},
{id:'projectileBlock',name:'Iron Guard',description:'Always active: 10% chance to block normal mob projectiles. +1 percentage point per rank (up to 30%).'}
]};

trees.warrior.push({id:'arrowPower',name:'Deadeye',description:'+3% basic arrow damage per rank'},{id:'drawSpeed',name:'Quick Draw',description:'+2% attack frequency per rank'},{id:'arrowReach',name:'Eagle Eye',description:'+2 px base bow range per rank (max 1500 px)'});

trees.warrior.push({id:'arcaneAffinity',name:'Arcane Affinity',description:'+3% basic bolt damage per rank'},{id:'spellweaver',name:'Spellweaver',description:'+2% basic attack frequency per rank'},{id:'arcaneReach',name:'Arcane Reach',description:'+2 px bolt range per rank (max 1500 px)'},{id:'spellAmplification',name:'Spell Amplification',description:'+1% base ability damage per rank (not basic attacks)'});

trees.warrior.push({id:'soulPower',name:'Soul Power',description:'+3% basic ghost bolt damage per rank'},{id:'soulHaste',name:'Soul Haste',description:'+2% basic attack frequency per rank'},{id:'soulReach',name:'Spirit Reach',description:'+2 px ghost bolt range per rank'},{id:'soulLegion',name:'Legion Bond',description:'+0.5% basic attack damage per living skeleton per rank (max 20 ranks). Does not affect skeleton damage or other skills.'},{id:'legionFortune',name:'Grave Fortune',description:'+1 percentage point chance per rank for Restless Legion to appear at later level-ups (10% base, 40% max; level 2 guaranteed).'});
const key='sg-mastery-v1:warrior';
export function mastery(){
 let p={};try{p=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{}
 if(progressBlocked())p={};else if(getAccount())p=cloudMastery();
 const ranks={};for(const s of trees.warrior)ranks[s.id]=Math.min(masteryRankCap(s.id),Math.max(0,Math.floor(Number(p.ranks?.[s.id])||0)));
 const xp=Math.max(0,Math.floor(Number(p.xp)||0)),earned=Math.floor(xp/250);
 const ledger={xp,ranks,classXp:Object.fromEntries(['warrior','ranger','sorcerer','necromancer'].map(id=>[id,classXp(p,id)]))};
 return {...ledger,earned,globalPoints:availablePoints(ledger,'health'),classPoints:availablePoints(ledger,'damage'),rangerPoints:availablePoints(ledger,'arrowPower'),sorcererPoints:availablePoints(ledger,'arcaneAffinity'),necromancerPoints:availablePoints(ledger,'soulPower')};
}
function save(p){try{localStorage.setItem(key,JSON.stringify(p));return true;}catch{return false;}}
export function earnMastery(amount,id='warrior'){if(progressBlocked()||!['warrior','ranger','sorcerer','necromancer'].includes(id))return false;if(getAccount())return earnCloudMastery(amount,id);return save(addMastery(mastery(),amount,id));}
export async function spendPoint(skill,amount=1){if(!Number.isSafeInteger(amount)||amount<1)return false;if(progressBlocked()||!trees.warrior.some(s=>s.id===skill))return false;if(getAccount())return await spendCloudMastery(skill,amount);const p=mastery();if(availablePoints(p,skill)<amount||p.ranks[skill]+amount>masteryUsefulRankCap(skill))return false;p.ranks[skill]+=amount;return save(p);}
