import {getAccount,progressBlocked,cloudMastery,earnCloudMastery,spendCloudMastery} from './progression.js';
export const trees={warrior:[
{id:'speed',name:'Swift Foot',description:'+2% movement speed per rank'},
{id:'damage',name:'Strength',description:'+3% damage per rank'},
{id:'haste',name:'Quick Strikes',description:'+2% attack speed per rank'},
{id:'health',name:'Vitality',description:'+5 maximum health per rank'},
{id:'armor',name:'Iron Skin',description:'Incoming damage divided by 1 + 0.02 × rank'},
{id:'pickup',name:'Attraction',description:'+5% pickup range per rank'},
{id:'xp',name:'Wisdom',description:'+3% experience gained per rank'},
{id:'heal',name:'Recovery',description:'+5 HP healed on level-up per rank'}
,{id:'reach',name:'Sword Mastery',description:'+1 pixel sword reach per rank'},
{id:'arc',name:'Sweeping Blade',description:'+1 degree attack arc per rank'}
]};
export const globalSkills=['speed','pickup','health','xp','heal'];
export const classSkills=['damage','haste','armor','reach','arc'];
export const rangerSkills=['arrowPower','drawSpeed','arrowReach'];
trees.warrior.push({id:'arrowPower',name:'Deadeye',description:'+3% arrow damage per rank'},{id:'drawSpeed',name:'Quick Draw',description:'+2% attack frequency per rank'},{id:'arrowReach',name:'Eagle Eye',description:'+2 pixels arrow range per rank'});
export const skillGroup=skill=>globalSkills.includes(skill)?globalSkills:rangerSkills.includes(skill)?rangerSkills:classSkills;
const key=id=>'sg-mastery-v1:'+id;
export function mastery(id='warrior'){
 let p={};try{p=JSON.parse(localStorage.getItem(key(id))||'{}')||{};}catch{}
 if(progressBlocked())p={};else if(getAccount())p=id==='warrior'?cloudMastery():{};
 const ranks={};for(const s of trees[id]||[])ranks[s.id]=Math.max(0,Math.floor(Number(p.ranks?.[s.id])||0));
 const xp=Math.max(0,Math.floor(Number(p.xp)||0)),earned=Math.floor(xp/250);
 const pointsFor=ids=>Math.max(0,earned-ids.reduce((a,id)=>a+ranks[id],0));
 return {xp,ranks,earned,globalPoints:pointsFor(globalSkills),classPoints:pointsFor(classSkills),rangerPoints:pointsFor(rangerSkills)};
}
function save(id,p){try{localStorage.setItem(key(id),JSON.stringify(p));return true;}catch{return false;}}
export function earnMastery(amount,id='warrior'){if(progressBlocked())return false;if(getAccount())return id==='warrior'&&earnCloudMastery(amount);const p=mastery(id);p.xp+=amount;return save(id,p);}
export async function spendPoint(skill,id='warrior'){if(progressBlocked())return false;if(getAccount())return id==='warrior'&&await spendCloudMastery(skill);const p=mastery(id);if(!trees[id]?.some(s=>s.id===skill)||(globalSkills.includes(skill)?p.globalPoints:rangerSkills.includes(skill)?p.rangerPoints:p.classPoints)<1||p.ranks[skill]>=1000)return false;p.ranks[skill]++;return save(id,p);}
