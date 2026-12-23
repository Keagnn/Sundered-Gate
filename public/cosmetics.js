// Skin unlock catalog. Older color purchases are retained in saves but cannot be equipped.
export const skins=[
 {id:'default',classId:'ranger',name:'Forest Ranger',cost:0,description:'The original hooded hunter.'},
 {id:'ranger_crystal_elf',classId:'ranger',name:'Crystal Elf',cost:2000,description:'A silver-haired elf clad in faceted crystal armor, with a matching crystal bow.'},
 {id:'default',classId:'warrior',name:'Warrior',cost:0,description:'The original steel-armored exile.'},
 {id:'warrior_demon',classId:'warrior',name:'Infernal Sovereign',cost:2000,description:'A horned demon in charcoal armor, crimson bat wings and drifting hellfire embers.'}
];
export const purchasableSkins=skins.filter(s=>s.cost>0);
export const legacyCosmeticIds=['ranger_obsidian','ranger_crimson','ranger_frost','warrior_obsidian','warrior_royal','warrior_emerald'];
