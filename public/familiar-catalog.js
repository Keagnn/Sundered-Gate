// Shared non-combat loot collection behavior for boss familiars.
export const familiarDefaults=Object.freeze({
 followDistance:72,followSide:12,leash:210,lootRadius:36
});
// Keep the historical ID so existing boss-chest discoveries remain valid.
export const ironWardenFamiliar=Object.freeze({
 ...familiarDefaults,id:'familiar_ashwing',name:'Mini Iron Warden',boss:'The Iron Warden',rarity:'Rare',dropChance:.03,
 description:'Follows you and actively gathers nearby gold and XP. Does not attack enemies.'
});
export const archonFamiliar=Object.freeze({
 ...familiarDefaults,id:'familiar_archon',name:'Mini Archon',boss:'The Last Archon',rarity:'Rare',dropChance:.03,
 description:'Follows you and actively gathers nearby gold and XP. Does not attack enemies.'
});
export const familiars=Object.freeze([ironWardenFamiliar,archonFamiliar]);
const byId=new Map(familiars.map(f=>[f.id,f]));
export const familiarSpec=id=>byId.get(id)||ironWardenFamiliar;
