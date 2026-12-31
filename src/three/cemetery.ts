import * as THREE from 'three';
import type {MemorialEntry} from '../game/types';
export function createCemetery():{root:THREE.Group;graves:THREE.Group}{
 const root=new THREE.Group(),graves=new THREE.Group();
 const earth=new THREE.MeshStandardMaterial({color:'#889d69',roughness:1});
 const path=new THREE.MeshStandardMaterial({color:'#d8cbb5',roughness:.9});
 const fence=new THREE.MeshStandardMaterial({color:'#d9d8c7',roughness:.9});
 const add=(geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number)=>{
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);root.add(m);return m;
 };
 const pad=add(new THREE.BoxGeometry(14,.12,12),earth,0,.055,0);pad.receiveShadow=true;
 add(new THREE.BoxGeometry(1.4,.05,11.6),path,0,.14,0);
 add(new THREE.BoxGeometry(13.5,.05,1.1),path,0,.14,0);
 // Open entry, modest white boundary; no inaccessible gate.
 for(const x of [-7,7])add(new THREE.BoxGeometry(.17,.65,12),fence,x,.325,0);
 add(new THREE.BoxGeometry(14,.65,.17),fence,0,.325,6);
 add(new THREE.BoxGeometry(5.9,.65,.17),fence,-4.05,.325,-6);add(new THREE.BoxGeometry(5.9,.65,.17),fence,4.05,.325,-6);
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;
 const ctx=canvas.getContext('2d')!;ctx.fillStyle='#f3f1e7';ctx.fillRect(0,0,768,192);ctx.fillStyle='#455e47';ctx.textAlign='center';ctx.font='bold 46px sans-serif';ctx.fillText('TANAH PERKUBURAN ISLAM',384,75);ctx.font='bold 34px sans-serif';ctx.fillText('TAMAN KENANGAN',384,136);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const board=add(new THREE.BoxGeometry(5.7,1.4,.12),new THREE.MeshStandardMaterial({map:tex}),0,1.83,-5.96);board.rotation.y=Math.PI;
 for(const x of [-2.4,2.4])add(new THREE.BoxGeometry(.15,2.1,.15),fence,x,1.05,-5.95);
 root.add(graves);return {root,graves};
}
// Every loss has a plot. Instancing keeps the total draw calls constant as the
// cemetery fills; plots adapt in size to the available space rather than disappearing.
export function syncCemetery(graves:THREE.Group,records:MemorialEntry[]){
 for(const child of [...graves.children]){
  if(child instanceof THREE.Mesh){child.geometry.dispose();if(child.material instanceof THREE.Material)child.material.dispose();}
  graves.remove(child);
 }
 if(!records.length)return;
 const plots=new THREE.InstancedMesh(new THREE.BoxGeometry(.78,.20,1.4),new THREE.MeshStandardMaterial({color:'#ad9876',roughness:1}),records.length);
 const markers=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.13,.17,2,7),new THREE.MeshStandardMaterial({color:'#e0d8c8',roughness:.95}),records.length*2);
 const matrix=new THREE.Matrix4(),q=new THREE.Quaternion();let index=0;
 function place(x:number,z:number,scale:number){
   const sc=new THREE.Vector3(scale,scale,scale);
   plots.setMatrixAt(index,matrix.compose(new THREE.Vector3(x,.14+.1*scale,z),q,sc));
   for(const [j,dz] of [-.55,.55].entries())markers.setMatrixAt(index*2+j,matrix.compose(new THREE.Vector3(x,.14+.29*scale,z+dz*scale),q,sc));
   index++;
 }
 const adults=records.filter(m=>!m.infant),infants=records.filter(m=>m.infant);
 for(const side of [-1,1]){
  const n=side<0?Math.ceil(adults.length/2):Math.floor(adults.length/2);
  if(n){
   const cols=Math.max(1,Math.ceil(Math.sqrt(n*5.5/8.3))),rows=Math.ceil(n/cols);
   const dx=5.5/cols,dz=8.3/rows,scale=Math.min(.84,dx/.9,dz/1.6);
   for(let i=0;i<n;i++)place(side*(.8+(i%cols+.5)*dx),-4.8+(Math.floor(i/cols)+.5)*dz,scale);
  }
  const small=side<0?Math.ceil(infants.length/2):Math.floor(infants.length/2);
  if(small){
   const cols=Math.max(1,Math.ceil(Math.sqrt(small*5.5/2))),rows=Math.ceil(small/cols);
   const dx=5.5/cols,dz=2/rows,scale=Math.min(.40,dx/.9,dz/1.6);
   for(let i=0;i<small;i++)place(side*(.8+(i%cols+.5)*dx),3.8+(Math.floor(i/cols)+.5)*dz,scale);
  }
 }
 plots.instanceMatrix.needsUpdate=true;markers.instanceMatrix.needsUpdate=true;plots.computeBoundingSphere();markers.computeBoundingSphere();
 graves.add(plots,markers);
}
