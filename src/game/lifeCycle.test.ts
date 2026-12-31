import test from 'node:test';
import assert from 'node:assert/strict';
import {createInitialLife,advanceOneYear,meetOnline,startDating,proposeToNeighbour,resolveEventOption} from './lifeSim';
import {tryForBaby,resolvePregnancy,babyRequirement,adoptOutChild,adultChildMatches,marryAdultChild,maritalStatus,familyMortality} from './lifeCycle';
import {childCaregiver} from './household';
import {buildTamanMoment,openTamanMoment} from './tamanMoments';
import {WORLD_LANDMARKS,NEIGHBOUR_HOUSES} from './worldData';
import {route,clear,blocked} from '../three/navigation';
import {syncCemetery} from '../three/cemetery';
import * as THREE from 'three';
function married(gender:'girl'|'guy'='guy'){
 const life=createInitialLife(gender,()=>.3,'M40');life.age=27;life.stage='adult';
 meetOnline(life,()=>.4);const n=life.neighbours.at(-1)!;n.relationship=100;n.romance=100;startDating(life,n.id);proposeToNeighbour(life,n.id,()=>0);
 return {life,sp:life.spouses[0],n};
}
test('pregnancy is delayed, not guaranteed, spaced by years and capped at seven total children',()=>{
 const {life,sp}=married();
 assert.equal(tryForBaby(life,sp.id,()=>.99).ok,false);assert.equal(life.children.length,0);
 assert.match(babyRequirement(life,sp.id)!,/tahun depan/);life.age++;
 assert.equal(tryForBaby(life,sp.id,()=>.1).ok,true);
 assert.equal(life.children.length,0);assert.equal(resolvePregnancy(life,()=>.5).playerDied,false);assert.ok(life.pregnancy);
 advanceOneYear(life,()=>.5);assert.equal(life.children.length,1);assert.equal(life.children[0].age,0);
 assert.match(life.activeEvent?.title??'',/Cahaya mata/);assert.match(babyRequirement(life,sp.id)!,/dua tahun/);
 life.activeEvent=null;life.age+=2;assert.equal(babyRequirement(life,sp.id),null);
 life.children=Array.from({length:7},(_,i)=>({...life.children[0],id:'cap-'+i,age:20,movedOut:true}));
 assert.match(babyRequirement(life,sp.id)!,/tujuh/);
});
test('miscarriage memorial and spacing, both-loss and mother-only outcomes are recorded without reset for father',()=>{
 for(const [roll,expectedChildren,expectedWidowed] of [[.05,0,0],[.004,0,1],[.012,1,1]] as const){
  const {life,sp,n}=married();tryForBaby(life,sp.id,()=>0);life.age++;
  const res=resolvePregnancy(life,()=>roll);
  assert.equal(res.playerDied,false);assert.equal(life.children.length,expectedChildren);
  assert.equal(life.widowed.length,expectedWidowed);assert.equal(life.alive,true);
  if(expectedChildren===0)assert.ok(life.memorials.some(m=>m.infant));
  if(expectedWidowed){assert.equal(n.alive,false);assert.equal(maritalStatus(life),'Duda');assert.ok(life.memorials.some(m=>m.id===n.id));
   if(expectedChildren)assert.equal(childCaregiver(life,life.children[0]).actor,'player');
  }
 }
});
test('female player can experience a loss or die during childbirth, healthy child retained on mother-only death',()=>{
 const {life,sp}=married('girl');tryForBaby(life,sp.id,()=>0);
 advanceOneYear(life,()=>.012);
 assert.equal(life.alive,false);assert.equal(life.deathSummary?.cause,'childbirth');assert.equal(life.children.length,1);
 const other=married('girl');tryForBaby(other.life,other.sp.id,()=>0);advanceOneYear(other.life,()=>.05);
 assert.equal(other.life.alive,true);assert.ok(other.life.memorials.some(m=>m.infant));assert.equal(other.life.children.length,0);
});
test('residents and parents can die at old age, deceased are recorded once; spouse illness/accident leaves widowed status',()=>{
 const {life,sp,n}=married();
 life.family[0].age=98;life.neighbours[0].age=98;
 familyMortality(life,()=>.999);
 assert.equal(life.family[0].alive,false);assert.equal(life.neighbours[0].alive,false);assert.equal(life.neighbours[0].isSingle,false);
 assert.equal(n.alive,false);assert.equal(life.spouses.length,0);assert.equal(maritalStatus(life),'Duda');
 assert.ok(life.memorials.some(m=>m.relation==='Ayah'||m.relation==='Ibu'));assert.ok(life.memorials.some(m=>m.cause==='usia lanjut'));
 const count=life.memorials.length;familyMortality(life,()=>.5);assert.equal(life.memorials.length,count);
});
test('infant adoption and adult child chooses spouse and moves out; record remains toward seven children',()=>{
 const {life,sp}=married();tryForBaby(life,sp.id,()=>0);life.age++;resolvePregnancy(life,()=>.5);
 const c=life.children[0];assert.ok(adoptOutChild(life,c.id).ok);assert.ok(c.adoptedOut&&c.movedOut);assert.equal(life.children.length,1);
 const grown={...c,id:'grown',adoptedOut:false,movedOut:false,age:24};life.children.push(grown);
 const profiles=adultChildMatches(life,grown);assert.equal(profiles.length,3);assert.ok(profiles.every(n=>n.gender!==grown.gender));
 assert.ok(marryAdultChild(life,grown.id,profiles[0].id).ok);assert.ok(grown.partnerName&&grown.movedOut);assert.equal(life.children.length,2);
});
test('original Malaysian humorous moments are accessible and limited per year',()=>{
 const life=createInitialLife('girl',()=>.3,'M40');life.age=8;
 assert.ok(openTamanMoment(life,()=>0));assert.match(life.activeEvent?.title??'',/Oyen/);
 const opt=life.activeEvent!.options[0];resolveEventOption(life,opt.id);
 assert.equal(openTamanMoment(life,()=>0),false);life.age++;
 assert.ok(buildTamanMoment(life,()=>0));
});
test('service district is behind residential area and cemetery is at edge',()=>{
 assert.equal(NEIGHBOUR_HOUSES.length,8);
 for(const id of ['hospital','school','library','shoplot','police','court'] as const)assert.ok(WORLD_LANDMARKS[id].pos[1]<=-23);
 assert.ok(WORLD_LANDMARKS.cemetery.pos[0]>=30);assert.match(WORLD_LANDMARKS.masjid.name,/Surau/);
});

test('new rear-district routes and cemetery are within the actual navigation bounds',()=>{const start:[number,number]=[0,3];for(const id of ['hospital','school','library','court','police','cemetery'] as const){const goal=WORLD_LANDMARKS[id].doorPos;assert.equal(blocked(goal,[]),false);assert.deepEqual(route(start,goal,[]).at(-1),goal);}assert.equal(clear([-10,-20],[10,-20],[{minX:-2,maxX:2,minZ:-22,maxZ:-18}]),false);});
test('every memorial has an instanced grave without adding one draw call per person',()=>{const group=new THREE.Group();syncCemetery(group,Array.from({length:115},(_,i)=>({id:'m'+i,name:'Kenangan '+i,age:i<25?0:72,year:50,cause:'usia lanjut' as const,relation:'Jiran',infant:i<25})));assert.equal(group.children.length,2);assert.equal((group.children[0] as THREE.InstancedMesh).count,115);assert.equal((group.children[1] as THREE.InstancedMesh).count,230);});
