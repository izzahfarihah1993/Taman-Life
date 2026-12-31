import test from 'node:test';
import assert from 'node:assert/strict';
import {createInitialLife,interactNeighbour,startDating,proposeToNeighbour,divorceSpouse,haveChild} from './lifeSim';
import {CATALOGUE_SIZE,catalogueProfile,connectCatalogue,listCatalogue} from './matchCatalogue';
import {flyoverProgress,createAirplane,positionFlyover} from '../three/airplane';
import * as THREE from 'three';

test('each gender has exactly 100 unique lightweight profiles; none enter the active state from browsing',()=>{
 for(const gender of ['girl','guy'] as const){
  const life=createInitialLife(gender,()=>.3,'M40');life.age=27;
  const original=life.neighbours.length;
  const profiles=listCatalogue(life);
  assert.equal(profiles.length,CATALOGUE_SIZE);assert.equal(CATALOGUE_SIZE,100);
  assert.equal(new Set(profiles.map(n=>n.id)).size,100);assert.equal(new Set(profiles.map(n=>n.name)).size,100);
  assert.ok(profiles.every(n=>n.gender!==gender&&n.age>=18&&n.onlineOnly));
  assert.equal(life.neighbours.length,original);
  assert.equal(new Set(profiles.map(n=>n.personality)).size,5);
  assert.equal(new Set(profiles.map(n=>n.bracket)).size,4);
 }
});
test('chosen profile appears only in online contacts, then spawns on accepted marriage and archives on childless divorce',()=>{
 const life=createInitialLife('guy',()=>.3,'M40');life.age=27;
 const before=life.neighbours.filter(n=>!n.onlineOnly).length;
 const p=catalogueProfile('girl',99,life.age);
 assert.ok(connectCatalogue(life,p.id).ok);assert.equal(life.neighbours.filter(n=>!n.onlineOnly).length,before);
 assert.ok(connectCatalogue(life,p.id).ok);assert.equal(life.neighbours.filter(n=>n.id===p.id).length,1);
 const n=life.neighbours.find(n=>n.id===p.id)!;
 for(let i=0;i<15;i++)interactNeighbour(life,n.id,'talk');
 assert.ok(startDating(life,n.id).ok);assert.ok(proposeToNeighbour(life,n.id,()=>0).accepted);
 assert.equal(life.neighbours.filter(n=>!n.onlineOnly).length,before+1);
 assert.ok(divorceSpouse(life,life.spouses[0].id,'Test'));
 assert.equal(life.neighbours.filter(n=>!n.onlineOnly).length,before);
 assert.equal(life.exes.length,1);assert.equal(life.age,27);
 assert.ok(connectCatalogue(life,catalogueProfile('girl',43,life.age).id).ok);
});
test('catalogue rejects minors and wrong gender; co-parent stays where child can find them',()=>{
 const life=createInitialLife('girl',()=>.3,'M40');
 const p=catalogueProfile('guy',1,26);
 assert.equal(connectCatalogue(life,p.id).ok,false);life.age=26;
 assert.equal(connectCatalogue(life,catalogueProfile('girl',1,26).id).ok,false);
 assert.ok(connectCatalogue(life,p.id).ok);const n=life.neighbours.at(-1)!;n.relationship=100;startDating(life,n.id);proposeToNeighbour(life,n.id,()=>0);
 haveChild(life,life.spouses[0].id,()=>.3);divorceSpouse(life,life.spouses[0].id,'Test');
 assert.equal(n.onlineOnly,false);
});
test('one flyover every 38 seconds; moves left to right and is hidden indoors',()=>{
 assert.equal(flyoverProgress(0),null);assert.equal(flyoverProgress(6),0);assert.equal(flyoverProgress(11),.5);assert.equal(flyoverProgress(16),null);assert.equal(flyoverProgress(44),0);
 const plane=createAirplane(),camera=new THREE.PerspectiveCamera(44,16/9,.2,200);
 camera.position.set(0,12,15);camera.lookAt(0,1,0);camera.updateMatrixWorld();
 positionFlyover(plane,camera,7,true);assert.ok(plane.visible);const x=plane.position.x;
 positionFlyover(plane,camera,15,true);assert.ok(plane.position.x>x);
 positionFlyover(plane,camera,7,false);assert.equal(plane.visible,false);
});
