import * as THREE from 'three';

// A single lightweight atmospheric aircraft, drawn well above the neighbourhood.
// Coordinates are in the upper viewing area, so it is visible even with an isometric camera.
export function flyoverProgress(seconds:number):number|null{
 const cycle=((seconds%38)+38)%38;
 return cycle>=6&&cycle<16?(cycle-6)/10:null;
}
export function createAirplane():THREE.Group{
 const plane=new THREE.Group();
 plane.name='Passing passenger airplane';
 const white=new THREE.MeshStandardMaterial({color:'#fcfaf4',roughness:.65,depthTest:false,depthWrite:false,fog:false});
 const blue=new THREE.MeshStandardMaterial({color:'#4f90af',roughness:.65,depthTest:false,depthWrite:false,fog:false});
 const navy=new THREE.MeshStandardMaterial({color:'#365a70',roughness:.6,depthTest:false,depthWrite:false,fog:false});
 const add=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number)=>{
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.renderOrder=20;plane.add(mesh);return mesh;
 };
 const body=add(new THREE.CapsuleGeometry(.28,2.8,3,10),white,0,0,0);body.rotation.z=-Math.PI/2;
 // Swept wings use one extruded silhouette, rather than many separate boxes.
 const shape=new THREE.Shape();
 shape.moveTo(.72,0);shape.lineTo(-.60,1.70);shape.lineTo(-1.04,1.70);shape.lineTo(-.28,0);
 shape.lineTo(-1.04,-1.70);shape.lineTo(-.60,-1.70);shape.closePath();
 const wing=add(new THREE.ExtrudeGeometry(shape,{depth:.10,bevelEnabled:false}),white,0,-.11,0);wing.rotation.x=Math.PI/2;
 const tail=add(new THREE.BoxGeometry(.48,.10,1.12),blue,-1.18,.02,0);
 tail.rotation.y=.12;
 const fin=add(new THREE.BoxGeometry(.46,.58,.09),blue,-1.26,.27,0);fin.rotation.z=-.28;
 for(const z of [-.72,.72]){
  const engine=add(new THREE.CapsuleGeometry(.19,.47,2,8),blue,-.06,-.20,z);engine.rotation.z=-Math.PI/2;
 }
 const cockpit=add(new THREE.SphereGeometry(.22,8,5),navy,1.17,.17,0);cockpit.scale.set(1,.42,.83);
 for(let i=0;i<5;i++)for(const sign of [-1,1]){
  add(new THREE.BoxGeometry(.11,.10,.025),navy,.69-i*.29,.07,sign*.26);
 }
 plane.scale.setScalar(.40);plane.visible=false;return plane;
}
export function positionFlyover(plane:THREE.Group,camera:THREE.PerspectiveCamera,seconds:number,outdoors:boolean){
 const t=outdoors?flyoverProgress(seconds):null;
 plane.visible=t!==null;
 if(t===null)return;
 const depth=16, halfHeight=Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*depth;
 const local=new THREE.Vector3((t*2.60-1.30)*halfHeight*camera.aspect,(.72+.07*Math.sin(t*Math.PI))*halfHeight,-depth);
 plane.position.copy(camera.localToWorld(local));
 plane.quaternion.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.62,-.25,.12)));
}
