// Global XP stays in the legacy warrior ledger; class XP is tracked separately.
export const globalSkills=['pickup','health','xp','heal','relicDuration'];
export const classSkills=['damage','haste','armor','reach','projectileBlock'];
export const rangerSkills=['arrowPower','drawSpeed','arrowReach'];
export const necromancerSkills=['soulPower','soulHaste','soulReach','soulLegion','legionFortune'];
export const sorcererSkills=['arcaneAffinity','spellweaver','arcaneReach','spellAmplification'];
export const PROJECTILE_BLOCK_BASE=10;
export const PROJECTILE_BLOCK_MAX_RANK=20;
export const masteryRankCap=skill=>({projectileBlock:PROJECTILE_BLOCK_MAX_RANK,soulLegion:20,legionFortune:30,relicDuration:100}[skill]??1000);
export const soulLegionBonus=(rank=0,alive=1)=>.005*Math.min(20,Math.max(0,Number(rank)||0))*Math.min(20,Math.max(0,alive));
export const legionCardChance=(rank=0)=>.10+.01*Math.min(30,Math.max(0,Number(rank)||0));
// Keep the original storage cap for existing paid ranks; stop purchases at meaningful combat limits.
export const masteryUsefulRankCap=skill=>({reach:400,arrowReach:580,arcaneReach:590,soulReach:590,pickup:617}[skill]??masteryRankCap(skill));
export const recoveryBonus=rank=>Math.max(0,Number(rank)||0);
export function masteryBonus(skill,rank){
 const n=Math.max(0,Number(rank)||0),fmt=x=>Number(x.toFixed(2));
 if(skill==='soulLegion')return '+'+fmt(soulLegionBonus(n)*100)+'% basic damage per living skeleton';
 if(skill==='legionFortune')return fmt(legionCardChance(n)*100)+'% summon-card chance';
 if(skill==='projectileBlock')return warriorBlockPercent(n)+'% block chance';
 if(skill==='reach')return '+'+Math.min(400,n)+' px (base sword)';
 if(skill==='arrowReach')return '+'+Math.min(1160,2*n)+' px (base bow)';
 if(skill==='arcaneReach'||skill==='soulReach')return '+'+Math.min(1180,2*n)+' px';
 if(skill==='pickup')return '+'+fmt(100*(Math.min(1200,90*(1+.02*n))/90-1))+'%';
 if(skill==='armor')return fmt(100*(1-1/(1+.02*n)))+'% damage reduction';
 if(skill==='relicDuration')return '+'+fmt(n*2)+'% item effect duration';
 if(skill==='heal')return '+'+fmt(recoveryBonus(n))+' HP';
 if(skill==='health')return '+'+n+' HP';
 return '+'+fmt(({damage:3,haste:2,xp:1,arrowPower:3,drawSpeed:2,arcaneAffinity:3,spellweaver:2,spellAmplification:1,soulPower:3,soulHaste:2}[skill]||0)*n)+'%';
}
export function warriorBlockPercent(rank=0){return PROJECTILE_BLOCK_BASE+Math.max(0,Math.min(PROJECTILE_BLOCK_MAX_RANK,Math.floor(Number(rank)||0)));}
export const classGroups={warrior:classSkills,ranger:rangerSkills,sorcerer:sorcererSkills,necromancer:necromancerSkills};
export const skillGroup=skill=>globalSkills.includes(skill)?globalSkills:rangerSkills.includes(skill)?rangerSkills:sorcererSkills.includes(skill)?sorcererSkills:necromancerSkills.includes(skill)?necromancerSkills:classSkills;
export const skillClass=skill=>globalSkills.includes(skill)?null:rangerSkills.includes(skill)?'ranger':sorcererSkills.includes(skill)?'sorcerer':necromancerSkills.includes(skill)?'necromancer':'warrior';
export const spent=(ranks,group)=>group.reduce((sum,id)=>sum+(Number(ranks?.[id])||0),0);
// Legacy XP was shared across all classes. Keep paid ranks, not duplicated unspent points.
export function classXp(m,id){
 const minimum=250*spent(m?.ranks,id==='warrior'?[...classSkills,'arc']:classGroups[id]||[]);
 return Math.max(minimum,Number(m?.classXp?.[id])||0);
}
export function addMastery(m,amount,id){
 if(id)m.classXp={...m.classXp,[id]:classXp(m,id)+amount};
 m.xp=(Number(m.xp)||0)+amount;
 return m;
}
export function availablePoints(m,skill){
 const id=skillClass(skill),xp=id?classXp(m,id):Number(m?.xp)||0;
 return Math.max(0,Math.floor(xp/250)-spent(m?.ranks,skillGroup(skill)));
}

// Permanent character level is derived from lifetime class mastery XP.
// Spending passive points never lowers a character level, and earning mastery continues at the cap.
export const CHARACTER_LEVEL_CAP=20;
export const CHARACTER_LEVEL_XP=250;
export function characterProgress(ledger,id){
 const xp=Math.max(0,Math.floor(classXp(ledger,id)));
 const level=Math.min(CHARACTER_LEVEL_CAP,1+Math.floor(xp/CHARACTER_LEVEL_XP));
 const maxed=level===CHARACTER_LEVEL_CAP;
 return {level,xp,maxed,xpIntoLevel:maxed?CHARACTER_LEVEL_XP:xp%CHARACTER_LEVEL_XP,xpForNextLevel:CHARACTER_LEVEL_XP};
}
