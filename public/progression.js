export const abilities=[
 {id:'whirlwind',name:'Whirlwind',rarity:'Uncommon',cost:250,description:'Automatic circular sword strikes.'},
 {id:'aegis',name:'Arcane Aegis',rarity:'Uncommon',cost:350,description:'Periodic protective shield.'},
 {id:'rift',name:'Hellfire Rift',rarity:'Legendary',cost:1000,description:'Overhead ground smash and molten shockwave.'}
];
const key='sg-warrior-progression-v1';
export function readProgress(){
 try{const p=JSON.parse(localStorage.getItem(key)||'{}');return {gold:Number.isSafeInteger(p.gold)&&p.gold>=0?p.gold:0,unlocked:abilities.filter(a=>Array.isArray(p.unlocked)&&p.unlocked.includes(a.id)).map(a=>a.id)};}catch{return {gold:0,unlocked:[]};}
}
export function addGold(amount){
 const p=readProgress();p.gold+=amount;try{localStorage.setItem(key,JSON.stringify(p));return p;}catch{return readProgress();}
}
export function buyAbility(id){
 const p=readProgress(),a=abilities.find(a=>a.id===id);
 if(!a||p.unlocked.includes(id)||p.gold<a.cost)return false;
 p.gold-=a.cost;p.unlocked.push(id);
 try{localStorage.setItem(key,JSON.stringify(p));return true;}catch{return false;}
}
