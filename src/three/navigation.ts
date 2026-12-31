export interface Rect {minX:number;maxX:number;minZ:number;maxZ:number}
export type Point = [number,number];
export const PAD = 0.55;
export function blocked(p:Point, rects:Rect[],pad=PAD): boolean {
  return p[0]<-45 || p[0]>45 || p[1]<-45 || p[1]>34 || rects.some(r=>p[0]>r.minX-pad && p[0]<r.maxX+pad && p[1]>r.minZ-pad && p[1]<r.maxZ+pad);
}
export function clear(a:Point,b:Point,rects:Rect[]):boolean{
  if(blocked(a,rects)||blocked(b,rects))return false;
  // Exact segment-vs-padded-rectangle slab test; avoids thousands of tiny
  // samples on longer routes to the rear service district.
  for(const r of rects){
    let from=0,to=1,hit=true;
    const ranges:[[number,number],[number,number]]=[[r.minX-PAD+1e-5,r.maxX+PAD-1e-5],[r.minZ-PAD+1e-5,r.maxZ+PAD-1e-5]];
    for(let i=0;i<2;i++){
      const d=b[i]-a[i],lo=ranges[i][0],hi=ranges[i][1];
      if(Math.abs(d)<1e-9){if(a[i]<lo||a[i]>hi){hit=false;break;}}
      else{const first=(lo-a[i])/d,last=(hi-a[i])/d;from=Math.max(from,Math.min(first,last));to=Math.min(to,Math.max(first,last));if(from>to){hit=false;break;}}
    }
    if(hit)return false;
  }
  return true;
}
export function nearestOpen(p:Point,rects:Rect[]):Point {
  if(!blocked(p,rects)) return p;
  for(let d=.5;d<12;d+=.5) for(let a=0;a<16;a++){ const t=a*Math.PI/8; const q:Point=[p[0]+Math.cos(t)*d,p[1]+Math.sin(t)*d]; if(!blocked(q,rects)) return q; }
  return p;
}
// Visibility graph through padded rectangle corners. Dijkstra selects a safe route rather than walking through walls.
export function route(start:Point,goal:Point,rects:Rect[]):Point[] {
  start=nearestOpen(start,rects);goal=nearestOpen(goal,rects);
  if(clear(start,goal,rects))return [goal];
  const nodes:Point[]=[start,goal];
  const q=PAD+.12;
  for(const r of rects)for(const x of [r.minX-q,r.maxX+q])for(const z of [r.minZ-q,r.maxZ+q])if(!blocked([x,z],rects))nodes.push([x,z]);
  const costs=nodes.map(()=>Infinity),prev=nodes.map(()=>-1),done=new Set<number>(); costs[0]=0;
  while(done.size<nodes.length){
    let u=-1; for(let i=0;i<nodes.length;i++)if(!done.has(i)&&(u===-1||costs[i]<costs[u]))u=i;
    if(u===-1||!Number.isFinite(costs[u]))break;
    if(u===1){const result:Point[]=[];for(let at=1;at!==0;at=prev[at])result.unshift(nodes[at]);return result;}
    done.add(u);
    for(let v=0;v<nodes.length;v++)if(!done.has(v)&&clear(nodes[u],nodes[v],rects)){ const cost=costs[u]+Math.hypot(nodes[u][0]-nodes[v][0],nodes[u][1]-nodes[v][1]);if(cost<costs[v]){costs[v]=cost;prev[v]=u;} }
  }
  return [];
}
