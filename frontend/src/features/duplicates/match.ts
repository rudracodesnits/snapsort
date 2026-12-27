import {hammingDistance} from '@core/utils'

export interface Fingerprint {
 id:string; width:number;height:number; exact:string;avg:string;diff:string
}
export interface Match { representative:Fingerprint; ids:string[];score:number }
export function matchImages(items:Fingerprint[]){
 // Input ordered by favorite, resolution, then size. Compare to the keeper
 // directly so chains of weak similarities cannot absorb unrelated images.
 const exact=new Map<string,Match>()
 for(const item of items){
 const prior=exact.get(item.exact)
 if(prior)prior.ids.push(item.id)
 else exact.set(item.exact,{representative:item,ids:[item.id],score:1})
 }
 const groups:Match[]=[]
 const bands=new Map<string,Match[]>()
 for(const group of exact.values()){
 if(group.ids.length>1){groups.push(group);continue}
 const item=group.representative
 if(!item.width||!item.height||/^([0-9a-f])\1+$/.test(item.avg))continue
 const keys=Array.from({length:16},(_,i)=>i+':'+item.avg.slice(i*4,i*4+4)+item.diff.slice(i*4,i*4+4))
 const candidates=new Set(keys.flatMap(key=>bands.get(key)??[]))
 let best:Match|undefined
 let score=.92
 for(const candidate of candidates){
 const other=candidate.representative
 if(Math.abs(item.width*other.height/(item.height*other.width)-1)>.04)continue
 const sim=1-(.4*hammingDistance(item.avg,other.avg)+.6*hammingDistance(item.diff,other.diff))/256
 if(sim>score){best=candidate;score=sim}
 }
 if(best){best.ids.push(item.id);best.score=Math.min(best.score,score,.999);continue}
 groups.push(group)
 for(const key of keys){
 const bucket=bands.get(key)??[]
 if(bucket.length<24){bucket.push(group);bands.set(key,bucket)}
 }
 }
 return groups.filter(g=>g.ids.length>1)
}
