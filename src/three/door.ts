import * as THREE from 'three';
// The facade has a real doorway cutout; the leaf is a hinged mesh rather than a painted rectangle.
export function doorwayShell(g:THREE.Group,w:number,h:number,d:number,y:number,mat:THREE.Material,opening=1.3,doorH=2.08) {
 const add=(sx:number,sy:number,sz:number,x:number,yy:number,z:number)=>{if(sx<=0||sy<=0||sz<=0)return; const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,yy,z);m.castShadow=true;m.receiveShadow=true;g.add(m);};
 const side=(w-opening)/2, center=(opening+side)/2;
 add(side,h,d,-center,y+h/2,0);add(side,h,d,center,y+h/2,0);
 add(opening,h-doorH,d,0,y+doorH+(h-doorH)/2,0);
 add(opening,doorH,Math.max(.1,d-1.6),0,y+doorH/2,-.8);
}
export function addHingedDoor(g:THREE.Group,width:number,height:number,y:number,z:number,material:THREE.Material,trim?:THREE.Material) {
 const pivot=new THREE.Group();pivot.position.set(-width/2,y,z);
 const leaf=new THREE.Mesh(new THREE.BoxGeometry(width,height,.14),material);
 leaf.position.set(width/2,height/2,0);leaf.castShadow=true;pivot.add(leaf);
 const knob=new THREE.Mesh(new THREE.SphereGeometry(.055,8,8),new THREE.MeshStandardMaterial({color:'#e6be63',roughness:.35}));
 knob.position.set(width*.83,height*.49,.11);pivot.add(knob);g.add(pivot);
 if(trim){for(const side of [-1,1]){const post=new THREE.Mesh(new THREE.BoxGeometry(.12,height+.13,.25),trim);post.position.set(side*(width/2+.07),y+height/2,z);g.add(post);}const top=new THREE.Mesh(new THREE.BoxGeometry(width+.26,.13,.25),trim);top.position.set(0,y+height+.07,z);g.add(top);}
 g.userData.doorPivot=pivot;g.userData.doorLocalZ=z;
 return pivot;
}
