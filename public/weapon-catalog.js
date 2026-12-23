// Stable weapon IDs; the default entries represent existing combat, not new mechanics.
export const weapons=Object.freeze([
 {id:'warrior_sword',classId:'warrior',name:'Iron Greatsword',attack:'Basic Slash',description:'Sweeping melee strikes with the Warrior’s existing sword.',starter:true},
 {id:'ranger_bow',classId:'ranger',name:'Hunter’s Bow',attack:'Bow Shot',description:'The Ranger’s existing ranged arrow attack.',starter:true},
 {id:'sorcerer_staff',classId:'sorcerer',name:'Arcane Staff',attack:'Arcane Bolt',description:'The Sorcerer’s existing magic attack.',starter:true}
].map(Object.freeze));
export const weaponsForClass=id=>weapons.filter(w=>w.classId===id);
export const defaultWeapon=id=>weaponsForClass(id).find(w=>w.starter)||null;
