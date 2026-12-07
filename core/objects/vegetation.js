import { createHillGrassGeometry, createGrassTuft } from './grass-geometries.js';
import { wildflowerRows, sunflowerRows } from './flower-recipes.js';

export const flowerSpecies=Object.freeze(['wildflower','sunflower','daisy','tulip','lavender','rose']);
export const shrubSpecies=Object.freeze(['round','hedge','flowering','fern']);
export const grassSpecies=Object.freeze(['tuft','meadow','reed','ornamental']);
const TAU=Math.PI*2;
const wrap=(n,m)=>((Math.trunc(n)%m)+m)%m;
const palettes={
 wildflower:[0xf2b247,0xd96590,0x9980d1,0xf395aa], sunflower:[0xf5c94e],
 daisy:[0xfff5df,0xffe7a4], tulip:[0xe35c70,0xf4bc50,0xda88b7,0xf5e6ca],
 lavender:[0x9274bd,0xb19bd6,0x77599f], rose:[0xb94a60,0xe38299,0xf4b2a9]
};
export function createVegetationGeometries(THREE){
 return {
  'plant-box':new THREE.BoxGeometry(),
  'plant-facet':new THREE.IcosahedronGeometry(1,0),
  'plant-round':new THREE.SphereGeometry(1,10,6),
  'plant-stem':new THREE.CylinderGeometry(1,1,1,10),
  'plant-tuft':createGrassTuft(THREE),
  'plant-hill-grass':createHillGrassGeometry(THREE),
 };
}
// All positions are relative to the requested root elevation. The recipe
// adapter uses the exact Flower Garden source geometry conventions.
export function renderFlower({part},{x,z,base=0,size=.55,species='wildflower',variant=0,yaw=0,color,cutoff=55}){
 const c=color??palettes[species]?.[wrap(variant,palettes[species].length)]??0xf2b247;
 const emit=(shape,t,row)=>part(shape,t,...row.slice(0,6),{yaw:row[6]??0,pitch:row[7]??0,cutoff});
 if(species==='wildflower'||species==='daisy'||species==='sunflower'){
   const sunflower=species==='sunflower';
   const rows=sunflower?sunflowerRows({x,y:base,z,h:size,r:size*.18,yaw}):
     wildflowerRows({x,y:base,z,h:size,bloom:size*.23,angle:yaw});
   for(const row of rows.stems)emit(sunflower?'plant-stem':'plant-box',0x4e823e,row);
   for(const row of rows.leaves)emit('plant-facet',0x6d9d4e,row);
   for(const row of rows.centers)emit(sunflower?'plant-round':'plant-facet',sunflower?0x78512e:0xffc950,row);
   for(const row of rows.petals)emit(sunflower?'plant-round':'plant-facet',c,row);
   if(species==='daisy'){
     for(let i=0;i<5;i++){
       const a=yaw+(i+.5)*TAU/5,r=size*.1771;
       emit('plant-facet',c,[x+Math.cos(a)*r,base+size,z+Math.sin(a)*r,size*.18,.038,size*.11,-a]);
     }
   }
   return;
 }
 const p=(shape,t,u,y,v,w,h,d,a=yaw,pitch=0,roll=0)=>part(shape,t,x+u*size,base+y*size,z+v*size,w*size,h*size,d*size,{yaw:a,pitch,roll,cutoff});
 p('plant-stem',0x51834a,0,.5,0,.022,1,.022);
 for(let i=0;i<2;i++){
   const a=yaw+i*Math.PI;
   p('plant-facet',0x749f59,Math.cos(a)*.12,.30+i*.22,Math.sin(a)*.12,.16,.045,.075,-a,0,.28);
 }
 if(species==='tulip'){
   p('plant-facet',c,0,1.02,0,.12,.17,.12);
   for(let i=0;i<6;i++){
     const a=yaw+i*TAU/6;
     p('plant-round',c,Math.cos(a)*.105,1.08,Math.sin(a)*.105,.095,.19,.070,-a,0,Math.sin(a)*.18);
   }
   p('plant-round',0xf5c46b,0,1.14,0,.065,.045,.065);
 }else if(species==='lavender'){
   for(let i=0;i<5;i++)for(let j=0;j<3;j++){
     const a=yaw+j*TAU/3+i*.6,r=.075*(1-i*.12);
     p('plant-facet',c,Math.cos(a)*r,.67+i*.105,Math.sin(a)*r,.07,.085,.07,a);
   }
 }else if(species==='rose'){
   for(let ring=0;ring<2;ring++)for(let j=0;j<(ring?5:7);j++){
     const a=yaw+j*TAU/(ring?5:7)+ring*.4,r=ring?.065:.13;
     p('plant-round',c,Math.cos(a)*r,.98+ring*.065,Math.sin(a)*r,.11-ring*.025,.085,.065,-a);
   }
   p('plant-facet',c,0,1.12,0,.055,.06,.055);
 }
}

export function renderShrub({part,collide=()=>{}},{x,z,base=0,size=.8,species='round',variant=0,yaw=0,color,cutoff=65,collision=false}){
 const greens=[0x47794b,0x639451,0x81aa61],c=color??greens[wrap(variant,3)];
 const p=(shape,t,u,y,v,w,h,d,a=0,pitch=0,roll=0)=>part(shape,t,x+(u*Math.cos(yaw)+v*Math.sin(yaw))*size,base+y*size,z+(-u*Math.sin(yaw)+v*Math.cos(yaw))*size,w*size,h*size,d*size,{yaw:a+yaw,pitch,roll,cutoff});
 if(species==='fern'){
   for(let j=0;j<7;j++){
     const a=j*TAU/7;
     p('plant-facet',greens[j%3],Math.sin(a)*.22,.32,Math.cos(a)*.22,.07,.045,.35,a,-.58);
     p('plant-facet',c,Math.sin(a)*.40,.43,Math.cos(a)*.40,.08,.04,.23,a,.32);
   }
 }else if(species==='hedge'){
   p('plant-box',c,0,.36,0,.92,.66,.65);
   for(let j=0;j<3;j++)p('plant-facet',greens[(j+wrap(variant,3))%3],(j-1)*.26,.66,0,.25,.22,.34,j);
 }else{
   p('plant-facet',c,0,.42,0,.38,.43,.39);
   for(let j=0;j<5;j++){
     const a=j*TAU/5+variant*.35;
     p('plant-facet',greens[j%3],Math.cos(a)*.26,.29+(j%2)*.12,Math.sin(a)*.26,.27,.29,.26,a);
     if(species==='flowering'){
       const t=[0xe58ea8,0xf4cf76,0xf2e6c8][wrap(j+variant,3)];
       p('plant-round',t,Math.cos(a)*.29,.56+(j%2)*.12,Math.sin(a)*.29,.085,.07,.085);
     }
   }
 }
 if(collision)collide(x,z,size*(species==='fern'?1:.94),size*.94,base+size*.83);
}

export function renderGrass({part},{x,z,base=0,size=.32,species='tuft',variant=0,yaw=0,color,cutoff=55}){
 const greens=[0x6e9851,0x81a657,0x6a944b,0x8bad5f],c=color??greens[wrap(variant,4)];
 if(species==='meadow'){
   // The hill-path mesh has native height .29; scale it to nominal height.
   const s=size/.29;
   part('plant-hill-grass',c,x,base,z,s,s,s,{yaw,cutoff});return;
 }
 if(species==='tuft'){
   part('plant-tuft',c,x,base,z,size*1.1,size,size*1.1,{yaw,cutoff});return;
 }
 const count=species==='reed'?4:5;
 for(let i=0;i<count;i++){
   const a=yaw+i*2.399963,r=size*.18,h=size*(.72+(i%3)*.14),px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
   if(species==='reed'){
     part('plant-stem',c,px,base+h/2,pz,size*.018,h,size*.018,{cutoff});
     part('plant-round',0x94734d,px,base+h,pz,size*.044,size*.13,size*.044,{cutoff});
   }else{
     part('plant-tuft',c,px,base,pz,size*.44,h,size*.44,{yaw:a,cutoff});
     if(i%2===0)part('plant-facet',0xd7bf8c,px,base+h*.92,pz,size*.045,size*.13,size*.045,{yaw:a,cutoff});
   }
 }
}

// Lightweight meadow variants for close-up playsets, using caller-shared geometry.
export function createWindBladeGeometry(THREE){return new THREE.ConeGeometry(1,1,3);}
export function buildMeadowFlower(parent,{mesh,matte,box,facet,round,x,y,z,h,color,large=false}){
  if(!large){
    mesh(box,matte(0x549b47),x,y+h/2,z,.04,h,.04,parent);
    mesh(facet,matte(color),x,y+h,z,.15,.10,.15,parent);
    mesh(facet,matte(0xf6b942),x,y+h+.065,z,.068,.055,.068,parent);
  }else{
    mesh(box,matte(0x549b47),x,y+h/2,z,.06,h,.06,parent);
    for(let k=0;k<5;k++)mesh(round,matte(color),x+Math.cos(k*1.257)*.16,y+h,z+Math.sin(k*1.257)*.16,.13,.055,.13,parent);
    mesh(round,matte(0xffd247),x,y+h+.055,z,.10,.065,.10,parent);
  }
}
export function buildMeadowShrub(parent,{mesh,matte,round,ground,x,z,scale:s=1}){
  for(const dx of [-.4,0,.45])mesh(round,matte(0x72af57),x+dx*s,ground(x+dx*s,z)+s*.3,z,s*.7,s*.65,s*.63,parent);
}
export function buildMeadowSunflower(parent,{mesh,matte,box,round,x=0,h=.63}){
  mesh(box,matte(0x4e9145),x,h/2,0,.055,h,.055,parent);
  for(let j=0;j<8;j++)mesh(round,matte(0xffcf40),x+Math.cos(j*Math.PI/4)*.18,h+Math.sin(j*Math.PI/4)*.18,.02,.12,.12,.07,parent);
  mesh(round,matte(0x8c5836),x,h,.08,.13,.13,.075,parent);
}

export function buildFlowerCluster(g,{mesh,matte,box,facet,round,index=0}){
      const colors=[0xffd24a,0xf58bb3,0xc5a2ed,0xfff5d4];
      for(let j=0;j<9;j++){
        const a=j*2.399963,r=j===0?0:.28+.12*(j%4);
        buildMeadowFlower(g,{mesh,matte,box,facet,round,x:Math.cos(a)*r,y:0,z:Math.sin(a)*r,h:.30+.095*(j%4),color:colors[(index+j)%4],large:true});
      }
}
