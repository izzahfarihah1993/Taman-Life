import { NEIGHBOUR_HOUSES, WORLD_LANDMARKS } from './worldData';
import type { Child, LifeState, Neighbour, Spouse } from './types';

export type HomeId = 'house' | string;
export function neighbourHome(n: Neighbour | undefined): HomeId {
  if (!n) return 'house';
  const direct = NEIGHBOUR_HOUSES.find(h => h.id === n.houseDoorId);
  if (direct) return direct.id;
  // Assign other residents the nearest existing residential lot, not an arbitrary new building.
  return NEIGHBOUR_HOUSES.reduce((best,h) =>
    Math.hypot(h.doorPos[0]-n.homePos[0],h.doorPos[1]-n.homePos[1]) <
    Math.hypot(best.doorPos[0]-n.homePos[0],best.doorPos[1]-n.homePos[1]) ? h : best
  ).id;
}
export function spouseHome(state: LifeState, spouse: Spouse): HomeId {
  return state.gender === 'guy' ? 'house' : neighbourHome(state.neighbours.find(n => n.id === spouse.neighbourId || n.name === spouse.name));
}
export function playerHome(state: LifeState): HomeId {
  return state.gender === 'girl' && state.spouses[0] ? spouseHome(state,state.spouses[0]) : 'house';
}
export function childCaregiver(state: LifeState, child: Child): {home: HomeId; actor: string} {
  const spouse = state.spouses.find(s => s.id === child.parentId || s.name === child.motherOrFatherName);
  if (state.gender === 'girl') return {home:playerHome(state), actor:'player'};
  const other = state.neighbours.find(n => n.id === child.otherParentNeighbourId || n.id === spouse?.neighbourId || n.name === child.motherOrFatherName);
  if (spouse) return {home:spouseHome(state,spouse),actor:other?.alive===false?'player':other?.id ?? 'player'};
  if(other?.alive===false)return {home:playerHome(state),actor:'player'};
  return {home:other ? neighbourHome(other) : 'house',actor:other?.id ?? 'player'};
}
export function childMobility(age:number): 'carried'|'stroller'|'walking' {
  return age < 1 ? 'carried' : age < 4 ? 'stroller' : 'walking';
}
export function homePoint(home: HomeId): [number,number] {
  return home === 'house' ? WORLD_LANDMARKS.house.doorPos : NEIGHBOUR_HOUSES.find(n=>n.id===home)?.doorPos ?? WORLD_LANDMARKS.house.doorPos;
}
