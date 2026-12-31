import assert from 'node:assert/strict';
import test from 'node:test';
import {createInitialLife,advanceOneYear,haveChild,divorceSpouse,proposeToNeighbour,enterInterior,visitLandmarkAction,meetOnline,interactNeighbour,startDating} from './lifeSim';
import {childCaregiver,childMobility,playerHome,spouseHome} from './household';
import {route,clear} from '../three/navigation';
test('birth begins at age zero, then stroller and independent childhood',()=>{
 const life=createInitialLife('girl',()=>.2,'M40');
 assert.equal(life.age,0);assert.equal(life.stage,'baby');
 advanceOneYear(life,()=>.99);assert.equal(life.age,1);assert.equal(life.stage,'toddler');
 life.activeEvent=null;for(let i=0;i<3;i++){advanceOneYear(life,()=>.99);life.activeEvent=null;}
 assert.equal(life.age,4);assert.equal(life.stage,'child');assert.equal(childMobility(0),'carried');assert.equal(childMobility(1),'stroller');assert.equal(childMobility(4),'walking');
});
function marriage(gender:'guy'|'girl'){
 const life=createInitialLife(gender,()=>.2,'M40');life.age=30;life.stage='adult';life.neighbours.forEach(n=>{n.age+=30;n.isKid=false;n.isTeen=false;});
 const mate=life.neighbours.find(n=>n.gender!==gender&&n.isSingle&&!n.isKid&&!n.isTeen&&n.age>=18)!;mate.relationship=100;mate.romance=100;mate.dating=true;life.activePartnerId=mate.id;
 assert.equal(proposeToNeighbour(life,mate.id,()=>0).accepted,true);return {life,mate,sp:life.spouses[0]};
}
test('spouse household moves on marriage, divorce and remarriage; child keeps other-parent identity',()=>{
 const {life,mate,sp}=marriage('guy');assert.equal(spouseHome(life,sp),'house');
 assert.equal(haveChild(life,sp.id,()=>.2).ok,true);const child=life.children[0];
 assert.equal(child.age,0);assert.equal(childCaregiver(life,child).actor,mate.id);assert.equal(childCaregiver(life,child).home,'house');
 divorceSpouse(life,sp.id,'Ujian');assert.equal(mate.isSingle,true);assert.notEqual(childCaregiver(life,child).home,'house');
 const second=life.neighbours.find(n=>n.id!==mate.id&&n.gender==='girl'&&n.isSingle&&!n.isKid&&!n.isTeen&&n.age>=18)!;
 second.relationship=100;second.romance=100;second.dating=true;life.activePartnerId=second.id;
 assert.equal(proposeToNeighbour(life,second.id,()=>0).accepted,true);assert.equal(spouseHome(life,life.spouses[0]),'house');assert.equal(childCaregiver(life,child).actor,mate.id);
});
test('female player shares husband home, then returns home on divorce',()=>{
 const {life,sp}=marriage('girl');assert.notEqual(playerHome(life),'house');assert.equal(haveChild(life,sp.id,()=>.2).ok,true);
 assert.equal(childCaregiver(life,life.children[0]).actor,'player');assert.equal(childCaregiver(life,life.children[0]).home,playerHome(life));
 divorceSpouse(life,sp.id,'Ujian');assert.equal(playerHome(life),'house');
});
test('hospital has an enterable interior and library study affects stats',()=>{
 const life=createInitialLife('girl',()=>.2,'M40');life.age=8;life.stage='child';
 assert.equal(enterInterior(life,'hospital','Hospital Taman Harmoni').ok,true);assert.equal(life.insideInterior?.kind,'hospital');
 enterInterior(life,'library','Perpustakaan');const before=life.spmPoints;
 assert.equal(visitLandmarkAction(life,'Perpustakaan','study_library').ok,true);assert.ok(life.spmPoints>before);
});
test('pathfinding detours around house walls',()=>{
 const obstacles=[{minX:-2,maxX:2,minZ:-3,maxZ:3}];const start:[number,number]=[-6,0],end:[number,number]=[6,0];
 const points=route(start,end,obstacles);assert.ok(points.length>=3);
 let prev=start;for(const point of points){assert.ok(clear(prev,point,obstacles));prev=point;}assert.deepEqual(prev,end);
});

test('online matches remain virtual until acceptance; rejection preserves life and permits a different match',()=>{
 const life=createInitialLife('guy',()=>.2,'M40');life.age=28;life.stage='adult';
 assert.equal(meetOnline(life,()=>.2).ok,true);const a=life.neighbours.at(-1)!;assert.equal(a.onlineOnly,true);
 for(let i=0;i<15;i++)interactNeighbour(life,a.id,'talk');assert.equal(startDating(life,a.id).ok,true);
 const money=life.stats.money;assert.equal(proposeToNeighbour(life,a.id,()=>.99).accepted,false);assert.equal(life.alive,true);assert.equal(life.stats.money,money);assert.equal(a.onlineOnly,true);assert.equal(life.activePartnerId,null);
 assert.equal(meetOnline(life,()=>.2).ok,true);const b=life.neighbours.at(-1)!;for(let i=0;i<15;i++)interactNeighbour(life,b.id,'talk');assert.equal(startDating(life,b.id).ok,true);assert.equal(proposeToNeighbour(life,b.id,()=>0).accepted,true);assert.equal(b.onlineOnly,false);assert.equal(spouseHome(life,life.spouses[0]),'house');
});
