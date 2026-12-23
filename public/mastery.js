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
]};
const key=id=>'sg-mastery-v1:'+id;
export function mastery(id='warrior'){
 let p={};try{p=JSON.parse(localStorage.getItem(key(id))||'{}')||{};}catch{}
 if(progressBlocked())p={};else if(getAccount())p=id==='warrior'?cloudMastery():{};
 const ranks={};for(const s of trees[id]||[])ranks[s.id]=Math.max(0,Math.floor(Number(p.ranks?.[s.id])||0));
 const xp=Math.max(0,Math.floor(Number(p.xp)||0)),earned=Math.floor(xp/100);
 return {xp,ranks,earned,points:Math.max(0,earned-Object.values(ranks).reduce((a,b)=>a+b,0))};
}
function save(id,p){try{localStorage.setItem(key(id),JSON.stringify(p));return true;}catch{return false;}}
export function earnMastery(amount,id='warrior'){if(progressBlocked())return false;if(getAccount())return id==='warrior'&&earnCloudMastery(amount);const p=mastery(id);p.xp+=amount;return save(id,p);}
export async function spendPoint(skill,id='warrior'){if(progressBlocked())return false;if(getAccount())return id==='warrior'&&await spendCloudMastery(skill);const p=mastery(id);if(!trees[id]?.some(s=>s.id===skill)||p.points<1||p.ranks[skill]>=1000)return false;p.ranks[skill]++;return save(id,p);}
