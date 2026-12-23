// Cosmetic palettes share the original rig geometry and bounded animation caches.
export const colorSchemes=[
 {id:'default',classId:'ranger',name:'Forest Green',cost:0,colors:{},swatches:['#27352e','#435c40','#788b51']},
 {id:'ranger_obsidian',classId:'ranger',name:'Obsidian',cost:400,colors:{dark:'#22232b',green:'#383b45',light:'#777e8b',leather:'#4d4b52'},swatches:['#22232b','#383b45','#777e8b']},
 {id:'ranger_crimson',classId:'ranger',name:'Crimson Hunt',cost:400,colors:{dark:'#482630',green:'#85404d',light:'#c87b76',leather:'#67433d'},swatches:['#482630','#85404d','#c87b76']},
 {id:'ranger_frost',classId:'ranger',name:'Frost Blue',cost:400,colors:{dark:'#20384f',green:'#3c6486',light:'#83b9d9',leather:'#4c5e6b'},swatches:['#20384f','#3c6486','#83b9d9']},
 {id:'default',classId:'warrior',name:'Crimson Steel',cost:0,colors:{},swatches:['#48202d','#87303e','#62616e']},
 {id:'warrior_obsidian',classId:'warrior',name:'Obsidian Steel',cost:400,colors:{red:'#363942',shade:'#20222a'},swatches:['#20222a','#363942','#62616e']},
 {id:'warrior_royal',classId:'warrior',name:'Royal Blue',cost:400,colors:{red:'#345b93',shade:'#26364f'},swatches:['#26364f','#345b93','#62616e']},
 {id:'warrior_emerald',classId:'warrior',name:'Emerald Steel',cost:400,colors:{red:'#376e52',shade:'#203c33'},swatches:['#203c33','#376e52','#62616e']}
];
export const purchasableColors=colorSchemes.filter(s=>s.cost>0);
export function paletteFor(classId,id){return colorSchemes.find(s=>s.classId===classId&&s.id===id)?.colors||{};}
