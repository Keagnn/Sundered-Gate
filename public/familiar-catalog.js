// Shared behavior for boss familiars. Individual pets may specialize damage,
// attack style and art without losing these common companion mechanics.
export const familiarDefaults=Object.freeze({
 followDistance:72,followSide:12,leash:210,aggroRadius:260,lootRadius:36,
 attackRange:46,attackInterval:.9,attackDuration:.52,windup:.16,hitTime:.286,swingHalfAngle:.87
});
// Keep the historical ID so existing boss-chest discoveries remain valid.
export const ironWardenFamiliar=Object.freeze({
 ...familiarDefaults,id:'familiar_ashwing',name:'Mini Iron Warden',boss:'The Iron Warden',rarity:'Rare',dropChance:.03,
 damage:32,
 description:'Actively hunts enemies near you with its flaming sword while gathering nearby gold and XP.'
});
export const familiars=Object.freeze([ironWardenFamiliar]);
const byId=new Map(familiars.map(f=>[f.id,f]));
export const familiarSpec=id=>byId.get(id)||ironWardenFamiliar;
