import test from 'node:test';
import assert from 'node:assert/strict';
import {createInitialLife,refreshCommunity,advanceOneYear,meetOnline,isPotentialMatch,startDating,endDating,proposeToNeighbour,divorceSpouse,spendQualityTime,infidelityRisk,buildEventForAge,resolveEventOption} from './lifeSim';

test('34 initial residents including diverse peers age into adult roles; new local singles arrive when needed',()=>{
 const life=createInitialLife('guy',()=>.3,'M40');
 assert.equal(life.neighbours.length,34);
 assert.equal(new Set(life.neighbours.map(n=>n.id)).size,34);
 assert.equal(new Set(life.neighbours.map(n=>n.name)).size,34);
 assert.equal(life.neighbours.filter(n=>n.generatedResident).length,20);
 assert.equal(life.neighbours.filter(n=>n.generatedResident&&n.age>=18).length,4);
 for(let i=0;i<17;i++){advanceOneYear(life,()=>.99);life.activeEvent=null;}
 assert.equal(life.age,24);
 const locals=life.neighbours.filter(n=>n.generatedResident);
 assert.ok(locals.every(n=>n.age>=18&&n.role!=='Budak Taman'&&n.role!=='Pelajar Sekolah'));
 assert.ok(locals.filter(n=>isPotentialMatch(life,n)).length>=6);
 life.neighbours.forEach(n=>{n.isSingle=false;});
 const count=life.neighbours.length;refreshCommunity(life,()=>.4);
 assert.equal(life.neighbours.length,count+2);
 assert.ok(life.neighbours.slice(-2).every(n=>n.isSingle&&!n.onlineOnly));
});
test('online search continues beyond original eight, even with predictable RNG, for both player genders',()=>{
 for(const g of ['guy','girl'] as const){
  const life=createInitialLife(g,()=>.3,'M40');life.age=32;
  for(let i=0;i<100;i++)assert.equal(meetOnline(life,()=>.2).ok,true);
  const online=life.neighbours.filter(n=>n.onlineOnly);
  assert.equal(online.length,100);assert.equal(new Set(online.map(n=>n.name)).size,100);
  assert.equal(new Set(online.map(n=>n.id)).size,100);
  assert.ok(online.every(n=>n.gender!==g&&n.age>=18));
  assert.ok(new Set(online.map(n=>n.personality)).size>=4);
 }
});
test('breakup and divorce allow moving on without reset, and block immediate re-proposal to ex',()=>{
 const life=createInitialLife('guy',()=>.3,'M40');life.age=30;
 meetOnline(life,()=>.3);const n=life.neighbours.at(-1)!;n.relationship=100;
 assert.ok(startDating(life,n.id).ok);const money=life.stats.money;
 assert.ok(endDating(life,n.id).ok);assert.equal(life.age,30);assert.equal(life.stats.money,money);
 assert.equal(startDating(life,n.id).ok,false);assert.equal(life.activePartnerId,null);
 meetOnline(life,()=>.3);const m=life.neighbours.at(-1)!;m.relationship=100;
 assert.ok(startDating(life,m.id).ok);assert.ok(proposeToNeighbour(life,m.id,()=>0).accepted);
 assert.ok(divorceSpouse(life,life.spouses[0].id,'Ujian'));
 assert.equal(proposeToNeighbour(life,m.id,()=>0).accepted,false);
 assert.equal(meetOnline(life,()=>.3).ok,true);
});
test('personality and trust govern rare cheating events; bonding and anniversary improve trust',()=>{
 const life=createInitialLife('guy',()=>.3,'M40');life.age=30;
 meetOnline(life,()=>.3);const n=life.neighbours.at(-1)!;n.relationship=100;startDating(life,n.id);proposeToNeighbour(life,n.id,()=>0);
 const sp=life.spouses[0];sp.affection=60;sp.trust=60;sp.personality='loyal';
 assert.equal(infidelityRisk(sp,32),0);
 const loyal=infidelityRisk(sp,34);
 assert.ok(loyal<.003);
 sp.personality='jealous';const strained=infidelityRisk(sp,34);assert.ok(strained>loyal&&strained<.035);
 assert.ok(spendQualityTime(life,sp.id).ok);assert.ok(infidelityRisk(sp,34)<strained);assert.equal(spendQualityTime(life,sp.id).ok,false);
 sp.lastConflictAge=34;assert.equal(infidelityRisk(sp,36),0);
 life.age=35;life.stats.money=0;
 const ev=buildEventForAge(life,()=>.99)!;assert.match(ev.title,/Ulang Tahun/);
 assert.equal(ev.options.length,1);life.activeEvent=ev;
 const trust=sp.trust;resolveEventOption(life,'picnic');assert.ok(sp.trust>trust);assert.equal(life.stats.money,0);
});
