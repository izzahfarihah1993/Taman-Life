import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {TamanWorld} from '../three/TamanWorld';

// Exercise the actual navigation/animation instance methods without a WebGL renderer.
function actor(id:string,x:number,z:number):any{
 const root=new THREE.Group();root.position.set(x,0,z);
 return {id,name:id,rig:{root,body:new THREE.Group(),leftFoot:new THREE.Group(),rightFoot:new THREE.Group()},home:new THREE.Vector2(x,z),altSpot:new THREE.Vector2(x+8,z),target:new THREE.Vector2(x+8,z),waitTimer:2,walkPhase:0,route:[[x+8,z]],destination:'routine',indoors:false};
}
function fixture(){
 const w=Object.create(TamanWorld.prototype) as any;
 const a=actor('chosen',1.6,12),b=actor('bystander',.5,12),f=actor('family',-1.3,12);
 const arrived:string[]=[],ended:string[]=[];
 Object.assign(w,{phase:'playing',playerPos:new THREE.Vector3(0,0,12),activeHome:'house',npcs:[a,b],familyActors:[f],childActors:[],petActors:[],farmActors:[],dependents:[],traffic:[],clouds:[],particles:[],doors:new Map(),doorOpenUntil:new Map(),interiorGroup:new THREE.Group(),portal:null,activeInteraction:null,pendingAutoOpen:null,pendingInteractionSeconds:0,keys:new Set(),virtualKeys:new Set(),routePoints:[],routeGoal:null,walkTarget:null,callbacks:{onArriveInteractable:(n:any)=>arrived.push(n.id),onInteractionEnd:()=>ended.push('end'),onNearbyChange:()=>{}},clock:{elapsedTime:0}});
 w.interiorGroup.visible=false;
 return {w,a,b,f,arrived,ended};
}
test('explicit target beats a closer bystander; only chosen resident stops, and resumes on close',()=>{
 const {w,a,b,f,arrived}=fixture();
 assert.equal(w.computeNearby().id,'bystander');
 assert.equal(w.openInteraction({kind:'neighbour',id:'chosen'}),true);
 assert.deepEqual(arrived,['chosen']);
 const pos=a.rig.root.position.clone(),other=b.rig.root.position.clone(),family=f.rig.root.position.clone();
 for(let i=0;i<100;i++)w.updateNpcs(.05,i*.05);
 assert.ok(a.rig.root.position.equals(pos));
 assert.ok(!b.rig.root.position.equals(other));assert.ok(!f.rig.root.position.equals(family));
 assert.equal(w.computeNearby(w.activeInteraction).id,'chosen');
 w.endInteraction();w.updateNpcs(.05,6);
 assert.ok(!a.rig.root.position.equals(pos));assert.equal(w.isInteracting(),false);
});
test('approaching a chosen actor freezes their route, then opens exact target and cancellation releases',()=>{
 const {w,a,b,arrived,ended}=fixture();a.rig.root.position.set(8,0,12);
 w.walkToInteractable('neighbour','chosen');assert.equal(w.isAutoWalking(),true);assert.equal(w.isInteracting(),false);
 const pos=a.rig.root.position.clone();w.updateNpcs(.1,0);assert.ok(a.rig.root.position.equals(pos));
 assert.equal(w.openInteraction({kind:'neighbour',id:'chosen'}),false);
 w.playerPos.set(7,0,12);
 assert.equal(w.openInteraction({kind:'neighbour',id:'chosen'}),true);
 assert.deepEqual(arrived,['chosen']);assert.equal(w.isAutoWalking(),false);
 w.cancelInteractionSelection();assert.deepEqual(ended,['end']);w.updateNpcs(.05,1);assert.ok(!a.rig.root.position.equals(pos));
});
test('family and nearby pets can be held; a disappeared target is not replaced',()=>{
 const {w,f}=fixture();assert.equal(w.openInteraction({kind:'family',id:f.id}),true);
 const start=f.rig.root.position.clone();w.updateNpcs(.2,0);assert.ok(f.rig.root.position.equals(start));
 w.endInteraction();w.updateNpcs(.1,1);assert.ok(!f.rig.root.position.equals(start));
 const pet=actor('pet',1,12);const p={id:'pet',name:'Oyen',species:'cat',rig:{root:pet.rig.root,body:pet.rig.body,tail:new THREE.Group()},home:pet.home,target:new THREE.Vector2(7,12),waitTimer:1,walkPhase:0};
 w.petActors=[p];assert.equal(w.openInteraction({kind:'pet',id:'pet'}),true);
 const petStart=p.rig.root.position.clone();w.updateNpcs(.1,2);assert.ok(p.rig.root.position.equals(petStart));
 w.petActors=[];assert.equal(w.computeNearby(w.activeInteraction),null);
 w.endInteraction();assert.equal(w.isInteracting(),false);
});
test('resident completing an exit walks toward their outdoor routine rather than back through the door',()=>{
 const {w,a}=fixture();a.homeId='n-0' as any;a.entryTarget=a.rig.root.position.clone() as any;a.departing=true as any;a.destination='home';a.route=[];
 // No doorway re-entry during the same frame, even when a threshold is available.
 w.threshold=()=>new THREE.Vector3(1,0,10);
 w.updateNpcs(.05,0);
 assert.equal(a.departing,false);assert.equal(a.entryTarget,undefined);assert.equal(a.destination,'home');
 a.waitTimer=0;w.updateNpcs(.05,1);
 assert.equal(a.destination,'routine');assert.ok(a.route.length>0);
});
