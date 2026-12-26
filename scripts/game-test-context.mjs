// Real pure game modules shared by test sandboxes. Browser APIs are mocked
// only at the boundary; rules, skill definitions and numeric specs stay real.
import * as titan from '../public/titan-art.js';
import * as movement from '../public/player-movement.js';
import * as grasp from '../public/grasp-of-the-dead.js';
import * as orbs from '../public/arcane-orbs.js';
import * as echo from '../public/arcane-echo.js';
import * as necromancerCombat from '../public/necromancer-combat.js';
import * as graveMist from '../public/grave-mist.js';
import * as trap from '../public/shrapnel-trap.js';
import * as rain from '../public/arrow-rain-art.js';
import * as knockback from '../public/knockback-art.js';
import * as aegis from '../public/aegis-art.js';
import * as fireball from '../public/fireball-art.js';
import * as catalog from '../public/ability-catalog.js';
import * as mastery from '../public/mastery-ledger.js';
import * as ashen from '../public/ashen-enemies.js';
import * as expansion from '../public/ashen-expansion.js';
import * as saint from '../public/hollow-saint.js';
import * as guardian from '../public/guardian-arena.js';
import * as archon from '../public/archon-arena.js';
export function gameDependencies(classId='warrior'){
 return {...titan,...movement,...grasp,...orbs,...echo,...necromancerCombat,...graveMist,...trap,...rain,...knockback,...aegis,...fireball,...catalog,...mastery,...ashen,...expansion,...saint,...guardian,...archon,
 classId,ranger:classId==='ranger',sorcerer:classId==='sorcerer',necromancer:classId==='necromancer',ranged:classId!=='warrior',ashenRealm:false};
}
