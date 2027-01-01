/** Gesture recognition is deliberately conservative: browsing never commits a choice. */
export type SwipeZone='browse'|'confirm';
export type ChoiceSwipe='previous'|'next'|'confirm'|'none';
export function classifyChoiceSwipe(zone:SwipeZone,dx:number,dy:number,cardWidth:number):ChoiceSwipe {
 if(zone==='confirm'){
  return dy<=-54&&Math.abs(dy)>=Math.abs(dx)*1.35?'confirm':'none';
 }
 const threshold=Math.min(72,Math.max(45,cardWidth*.19));
 if(Math.abs(dx)<threshold||Math.abs(dx)<Math.abs(dy)*1.25)return 'none';
 return dx<0?'next':'previous';
}
export function nextChoiceIndex(index:number,count:number,direction:'previous'|'next'):number{
 return Math.max(0,Math.min(Math.max(0,count-1),index+(direction==='next'?1:-1)));
}
