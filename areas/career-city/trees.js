import { roadEdges, roadHalfWidth, sidewalkWidth, footpaths, walkingRoutes, infillLots, workplaceLots, sites, siteFootprint, parkingLots, park, meadow, marketSquare } from './layout.js';

export const treeSpecies=Object.freeze(['oak','pine','cherry','maple','cypress','palm']);
const palette={
 oak:[0x39734e,0x508c54,0x6b9d58],pine:[0x245e50,0x36795d,0x518b62],
 cherry:[0xb96f8a,0xe0a1b0,0xf3c4c6],maple:[0xad7140,0xcd934a,0xe7b761],
 cypress:[0x36765a,0x528d62,0x6fa06b],palm:[0x357b55,0x4d9a60,0x79ad61]
};
const radius=(s,k)=>s*({oak:.56,pine:.40,cherry:.59,maple:.55,cypress:.27,palm:.54}[k]??.56);
const diameter=(s,k)=>s*(k==='palm'?.09:k==='cypress'?.10:.12);
const root=(s,k)=>Math.max(.55,diameter(s,k)*.85);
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
 if(rect(x,z,marketSquare.x-14,marketSquare.x+14,marketSquare.z-8.5,marketSquare.z+8.5)<q)return 'market';
 for(const [cx,cz,w,d] of [[-60,-56,17.5,9.5],[32,-61,17.5,10.3],[-30,70,7.7,12.2],[-33.5,-56.9,13,10],[82.8,-56.3,10,13],[62.7,6.25,9,9],[4.1,74.2,10,9]])if(rect(x,z,cx-w/2,cx+w/2,cz-d/2,cz+d/2)<q)return 'public space';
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

export function renderCityTree({part,collide},x,z,size,variant=0,base=0,species='oak',{planter=false}={}){
 const colors=palette[species]??palette.oak,seed=variant*.713+x*.013+z*.019;
 const bark=species==='palm'?0x9f7953:species==='cherry'?0x765448:0x805a40,trunk=diameter(size,species);
 const h=species==='palm'?.98:species==='pine'?.47:species==='cypress'?.50:.66;
 const crown=(color,u,y,v,w,ht,d,a=0)=>part('crown',color,x+u*size,base+y*size,z+v*size,w*size,ht*size,d*size,{yaw:a});
 const pole=(color,y,ht,w,dx=0,dz=0,opts={})=>part('tree-trunk',color,x+dx,base+y,z+dz,w,ht,w,opts);
 if(!planter)part('round',0x80775a,x,base+.012,z,trunk*2.25,.024,trunk*2.25);
 pole(bark,size*h/2,size*h,trunk);
 if(species!=='palm'){
   for(let j=0;j<3;j++){
     const a=seed+j*2.094,len=size*.24;
     part('crown',bark,x+Math.cos(a)*trunk*.52,base+trunk*.21,z+Math.sin(a)*trunk*.52,trunk*1.2,trunk*.48,trunk*.76,{yaw:-a,cutoff:52});
     pole(bark,size*(h-.14),len,trunk*.43,Math.cos(a)*len*.23,Math.sin(a)*len*.23,{roll:-.78,yaw:-a,cutoff:68});
   }
   part('tree-trunk',0x997357,x+trunk*.17,base+size*h*.31,z-trunk*.13,trunk*.24,size*h*.36,trunk*.23,{cutoff:48,roll:.045});
 }
 if(species==='pine'){
   for(let j=0;j<3;j++){const w=[.79,.62,.40][j]*size;part('tree-cone',colors[j],x,base+size*(.62+j*.235),z,w,size*(.57-j*.045),w,{yaw:seed+j*.22});}
 }else if(species==='cypress'){
   for(let j=0;j<3;j++)crown(colors[j],0,.65+j*.25,0,.49-j*.105,.72-j*.09,.47-j*.08,seed+j);
 }else if(species==='palm'){
   for(let j=0;j<7;j++)part('tree-frond',colors[j%3],x,base+size*.98,z,size*.22,size*.42,size*.53,{yaw:seed+j*Math.PI*2/7});
   for(let j=0;j<4;j++){const a=seed+j*1.57;part('crown',0x90663e,x+Math.cos(a)*trunk*.42,base+size*.97,z+Math.sin(a)*trunk*.42,trunk*.8,trunk*.9,trunk*.8,{cutoff:55});}
   for(let j=1;j<=5;j++)part('round',0xb99a72,x,base+size*h*j/6,z,trunk*(1.04-j*.035),size*.018,trunk*(1.04-j*.035),{cutoff:55});
 }else{
   crown(colors[0],0,.82,0,.78,.82,.78,seed);
   for(let j=0;j<5;j++){const a=seed+j*2.399963,r=.19+(j%2)*.025;crown(colors[(j+1)%3],Math.cos(a)*r,.84+(j%3)*.085,Math.sin(a)*r,.60+(j%2)*.06,.57+(j%3)*.07,.59+(j%2)*.04,a);}
   crown(colors[2],.025,1.14,-.035,.53,.48,.52,seed+1);
   if(species==='cherry'||species==='maple')for(let j=0;j<4;j++){const a=seed+j*1.63;part('crown',species==='cherry'?0xf8d5d5:0xf1c66e,x+Math.cos(a)*size*.36,base+size*(.85+j%2*.15),z+Math.sin(a)*size*.36,size*.18,size*.15,size*.17,{yaw:a,cutoff:58});}
 }
 collide(x,z,trunk*1.25,trunk*1.25,base+size*h);
}
