import { roadEdges, roadHalfWidth, sidewalkWidth, footpaths, walkingRoutes, infillLots, workplaceLots, sites, siteFootprint, parkingLots, park, meadow, marketSquare, eastFrontage, koiGarden, schoolCampus } from './layout.js';

import { treeSpecies, treeCanopyRadius as radius, treeRootClearance as root } from '../../core/objects/trees.js';
export { treeSpecies } from '../../core/objects/trees.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rect=(x,z,l,r,b,f)=>Math.hypot(Math.max(l-x,0,x-r),Math.max(b-z,0,z-f));
function segment(x,z,[a,b]){
 const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
 return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
}
const paths=[...footpaths,...walkingRoutes.map(r=>r.points)].flatMap(r=>r.slice(1).map((b,i)=>[r[i],b]));
function local(lot,x,z){const dx=x-lot.x,dz=z-lot.z,c=Math.cos(lot.yaw),s=Math.sin(lot.yaw);return [dx*c-dz*s,dx*s+dz*c];}

export function treeSiteClearance(x,z,size,species,zone='grove',obstacles=[],placed=[]){
 const r=radius(size,species),q=root(size,species);
 if(Math.max(Math.abs(x),Math.abs(z))+r>111.7)return 'boundary';
 const margin=Math.max(roadHalfWidth+sidewalkWidth+q+.12,roadHalfWidth+r+.45);
 // Conservative square ends also cover the paved corners of intersections.
 for(const [a,b] of roadEdges)if(x>=Math.min(a[0],b[0])-margin&&x<=Math.max(a[0],b[0])+margin&&z>=Math.min(a[1],b[1])-margin&&z<=Math.max(a[1],b[1])+margin)return 'road/sidewalk';
 if(paths.some(e=>segment(x,z,e)<1.15+q+.28))return 'walking path';
 if(zone==='park'){
   const dx=x-park.x,dz=z-park.z;
   if(Math.hypot(dx,dz)+q>13.35||Math.abs(dx)<3.2+q||Math.abs(dz)<2.5+q)return 'park path';
 }else if(Math.hypot(x-park.x,z-park.z)<14+q)return 'park';
 if(zone==='meadow'){
   const dx=x-meadow.x,dz=z-meadow.z;
   if(Math.hypot(dx/15.1,dz/10.7)>1-q/12||Math.hypot(dx,dz)<4.8)return 'meadow lawn';
 }
 if(Math.hypot((x-meadow.x-8.5)/5.9,(z-meadow.z-1.2)/4.6)<1+q/4)return 'pond';
 if(rect(x,z,schoolCampus.left,schoolCampus.right,schoolCampus.north,schoolCampus.south)<r+.25)return 'school campus';
 if(rect(x,z,-89.6,-77.1,-85.65,-41.85)<r+.25)return 'west residential frontage';
 if(rect(x,z,eastFrontage.rearFenceX,eastFrontage.fenceX,-48.5,-28.5)<r+.28)return 'east residential yards';
 if(rect(x,z,46.9,59.2,-46.2,-43.65)<r+.35)return 'Sunset Mart stair';
 if(rect(x,z,koiGarden.x-koiGarden.width/2,koiGarden.x+koiGarden.width/2+1.5,koiGarden.z-koiGarden.depth/2,koiGarden.z+koiGarden.depth/2)<r+.28)return 'koi garden';
 if(rect(x,z,marketSquare.x-14,marketSquare.x+14,marketSquare.z-8.5,marketSquare.z+8.5)<q)return 'market';
 for(const [cx,cz,w,d] of [[-30,70,7.7,12.2],[82.8,-56.3,10,13],[61.5,4.8,11,7],[4.1,74.2,10,9]])if(rect(x,z,cx-w/2,cx+w/2,cz-d/2,cz+d/2)<q)return 'public space';
 for(const lot of infillLots){
   const [u,v]=local(lot,x,z),w=lot.width/2,d=lot.depth/2;
   if(rect(u,v,-w,w,-d,d)<r+.28)return 'building';
   const house=lot.kind==='house'||lot.kind==='rowhouse',doorX=house?-lot.width*.24:0;
   const entryHalf=lot.label?w+1:house?1.55:1.65;
   if(v>=d-q&&v<=d+(lot.tower==='slate'||lot.tower==='cedar'?3.4:9)+q&&Math.abs(u-doorX)<entryHalf+r*.6)return 'entrance';
   if(house&&v>=d-q&&v<=d+4.5+q&&Math.abs(u)<1.5+q)return 'front path';
 }
 for(const lot of workplaceLots){
   const [u,v]=local(lot,x,z),{left,right,back,front}=siteFootprint(sites[lot.id]);
   if(rect(u,v,left,right,back,front)<r+.32)return 'workplace';
   if(v>=front-q&&v<=21+q&&u>=left-r&&u<=right+r)return 'garage/office apron';
 }
 for(const lot of parkingLots){
   const [u,v]=local(lot,x,z),w=(lot.bays*3.02+1.5)/2;
   if(rect(u,v,-w,w,-lot.depth/2,lot.curbDistance+2)<q+.3)return 'parking';
 }
 for(const o of obstacles){
   if(!(o.height>.34)||![o.left,o.right,o.front,o.back].every(Number.isFinite))continue;
   if(rect(x,z,o.left,o.right,Math.min(o.front,o.back),Math.max(o.front,o.back))<q+.3)return 'prop/collision';
 }
 if(placed.some(t=>Math.hypot(x-t.x,z-t.z)<Math.max(q+root(t.size,t.species)+.55,.72*(r+radius(t.size,t.species)))))return 'other tree';
 return null;
}

export function planCityTrees(requests,obstacles=[]){
 const planted=[],removed=[];
 for(const [i,t] of requests.entries()){
   const zone=t.zone??'grove',species=t.species??treeSpecies[((i+Math.trunc(t.variant??0))%6+6)%6],size=t.size;
   const reason=treeSiteClearance(t.x,t.z,size,species,zone,obstacles,planted);
   const limit=zone==='street'?8:zone==='park'?4:zone==='meadow'?5:9;
   let point;
   for(let r=0;r<=limit&&!point;r+=.5){
     const n=r===0?1:Math.max(12,Math.ceil(r*10));
     for(let j=0;j<n;j++){
       const a=j*Math.PI*2/n+i*2.399963,x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r;
       if(!treeSiteClearance(x,z,size,species,zone,obstacles,planted)){point={x,z};break;}
     }
   }
   if(!point){removed.push({...t,species,reason:reason??'no free site'});continue;}
   planted.push({...t,...point,zone,species,base:zone==='park'?.12:zone==='meadow'?.04:0,
     moved:Math.hypot(point.x-t.x,point.z-t.z)>.01,reason});
 }
 return {planted,removed,requested:requests.length};
}

