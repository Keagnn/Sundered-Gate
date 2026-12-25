// Skin unlock catalog. Older color purchases are retained in saves but cannot be equipped.
export const skinTiers=Object.freeze({default:{name:'Default',cost:0,color:'#a19b9a'},common:{name:'Common',cost:500,color:'#c8c4b8'},rare:{name:'Rare',cost:1000,color:'#79b9ef'},epic:{name:'Epic',cost:2000,color:'#c69af5'},legendary:{name:'Legendary',cost:4000,color:'#ffd36a'}});
export const skins=[
 {id:'default',classId:'necromancer',name:'Gravekeeper',tier:'default',description:'A shadowed bone-armored exile with a spectral sceptre.'},
 {id:'default',classId:'ranger',name:'Forest Ranger',tier:'default',description:'The original hooded hunter.'},
 {id:'ranger_crystal_elf',classId:'ranger',name:'Crystal Elf',tier:'legendary',description:'A silver-haired elf clad in faceted crystal armor, with a matching crystal bow.'},
 {id:'default',classId:'warrior',name:'Warrior',tier:'default',description:'The original steel-armored exile.'},
 {id:'warrior_demon',classId:'warrior',name:'Infernal Sovereign',tier:'legendary',description:'A horned demon in charcoal armor, crimson bat wings and drifting hellfire embers.'},
 {id:'default',classId:'sorcerer',name:'Sorcerer',tier:'default',description:'The original blue-robed wizard.'},
 {id:'sorcerer_seraph',classId:'sorcerer',name:'Celestial Archmage',tier:'legendary',description:'A radiant angelic wizard in flowing white and gold robes, crowned with a golden halo and surrounded by glowing starlight.'}
].map(s=>({...s,cost:skinTiers[s.tier].cost}));
export const purchasableSkins=skins.filter(s=>s.cost>0);
export const legacyCosmeticIds=['ranger_obsidian','ranger_crimson','ranger_frost','warrior_obsidian','warrior_royal','warrior_emerald'];
