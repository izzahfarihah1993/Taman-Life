export type XY={x:number;y:number};
export type CameraDelta={yaw:number;pitch:number;zoomFactor:number};
const neutral=():CameraDelta=>({yaw:0,pitch:0,zoomFactor:1});
export function boundedZoom(distance:number,factor:number){return Math.max(8.5,Math.min(30,distance*factor));}
export function boundedPitch(pitch:number){return Math.max(.30,Math.min(1.03,pitch));}
/** Distinguish a tap from one-finger orbit and two-finger pinch. Pointer ids prevent accidental walks on release. */
export class CameraGesture{
 private points=new Map<number,XY>();
 private origin:XY|null=null;
 private moved=false;
 get count(){return this.points.size;}
 start(id:number,point:XY){
  if(this.points.size===0){this.origin=point;this.moved=false;}
  this.points.set(id,point);if(this.points.size>1)this.moved=true;
 }
 move(id:number,point:XY,touch:boolean):CameraDelta{
  const previous=this.points.get(id);if(!previous)return neutral();
  const prior=[...this.points.values()];this.points.set(id,point);
  const current=[...this.points.values()];
  if(current.length>=2){
   this.moved=true;
   const dist=(p:XY[])=>Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
   const before=dist(prior),after=dist(current);
   const centerDx=(current[0].x+current[1].x-prior[0].x-prior[1].x)/2;
   return {yaw:-centerDx*.006,pitch:0,zoomFactor:before>8&&after>8?before/after:1};
  }
  if(this.origin&&Math.hypot(point.x-this.origin.x,point.y-this.origin.y)>5)this.moved=true;
  if(!this.moved)return neutral();
  const dx=point.x-previous.x,dy=point.y-previous.y;
  return {yaw:-dx*(touch?.011:.0065),pitch:touch?dy*.0035:0,zoomFactor:1};
 }
 end(id:number,cancel=false):boolean{
  if(!this.points.has(id))return false;
  if(cancel)this.moved=true;
  const tap=this.points.size===1&&!this.moved;
  this.points.delete(id);
  if(!this.points.size){this.origin=null;this.moved=false;}
  return tap;
 }
 reset(){this.points.clear();this.origin=null;this.moved=false;}
}
export function isTyping(target:EventTarget|null):boolean{
 if(typeof HTMLElement==='undefined'||!(target instanceof HTMLElement))return false;
 return ['INPUT','TEXTAREA','SELECT'].includes(target.tagName)||target.isContentEditable;
}
