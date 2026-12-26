// Starting speed in world pixels per second, before run upgrades or slows.
export const BASE_MOVE_SPEED=195;
export const RANGER_MOVE_SPEED=210;
export const baseMoveSpeed=classId=>classId==='ranger'?RANGER_MOVE_SPEED:BASE_MOVE_SPEED;
