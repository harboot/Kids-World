import { SURFACE_GAP } from '../../core/geometry.js';

export const coastlineSide='south';
const palette=[0x9aaeb5,0xc2b59c,0x8e9fae,0xc5a38a,0xa4b8b0,0xb5b4c3];
const windows=[0x557782,0x668994,0x456b80,0x759ba3];
const roofColors=[0x5f7880,0x75858b,0x8c8f92,0x8d857c];

// Exterior scenery only: no new obstacles, missions, or playable terrain.
export function addCoastalBackdrop(THREE,scene,{part},limit){
 const shoreStart=limit,reach=280,groundY=-SURFACE_GAP.trim;
 // Grass underneath the playable city stops at the coastal boundary.
 part('plane',0x8fba78,0,groundY,(shoreStart-reach)/2,reach*2,shoreStart+reach,1);
 // Separate outer urban apron, sidewalks and an implied outer ring road.
 for(const side of [-1,1]){
   part('plane',0xc7c5b4,side*(limit+30),groundY+.012,0,60,limit*2,1);
   part('plane',0x697681,side*(limit+6),groundY+.026,0,7.6,limit*2,1);
   part('plane',0xded4b9,side*(limit+11),groundY+.039,0,2.4,limit*2,1);
 }
 part('plane',0xc7c5b4,0,groundY+.012,-limit-30,(limit+60)*2,60,1);
 part('plane',0x697681,0,groundY+.026,-limit-6,(limit+12)*2,7.6,1);
 part('plane',0xded4b9,0,groundY+.039,-limit-11,(limit+12)*2,2.4,1);
 const box=(c,x,y,z,w,h,d)=>part('box',c,x,y,z,w,h,d);
 function tower(x,z,w,d,h,k,face){
   const c=palette[k%palette.length],glass=windows[k%windows.length],trim=roofColors[k%roofColors.length];
   const y0=groundY+.05;
   box(c,x,y0+h/2,z,w,h,d);
   // A podium and a stepped crown break up the distant silhouette.
   box(trim,x,y0+1.8,z,w+.5,3.6,d+.5);
   box(trim,x,y0+h+.23,z,w+.35,.46,d+.35);
   const capH=1.5+(k%3)*1.15;
   box(c,x+(k%2?.6:-.6),y0+h+.46+capH/2,z,w*.59,capH,d*.59);
   box(trim,x+(k%2?.6:-.6),y0+h+.46+capH+.13,z,w*.63,.26,d*.63);
   // Broad inset window bays in bands, without expensive small repeated panes.
   const fronts=face==='north'?[[0,1]]:face==='west'?[[1,0]]:[[-1,0]];
   for(const [sx,sz] of fronts){
     const span=sz?w:d,step=3.25,count=Math.floor((h-5.4)/step);
     for(let row=0;row<count;row++){
       const y=y0+5.0+row*step;
       if(k%3===0){
         for(const u of [-.24,.24])box(glass,x+sz*u*span+sx*(w/2+.035),y,z+sx*u*span+sz*(d/2+.035),sz?span*.39:.05,1.75,sx?span*.39:.05);
       }else{
         box(glass,x+sx*(w/2+.035),y,z+sz*(d/2+.035),sz?span*.82:.05,1.68,sx?span*.82:.05);
       }
     }
     for(const u of [-.35,0,.35]){
       if(k%3===0&&u===0)continue;
       box(trim,x+sz*u*span+sx*(w/2+.075),y0+(h+3.7)/2,z+sx*u*span+sz*(d/2+.075),sz?.16:.085,h-3.7,sx?.16:.085);
     }
   }
 }
 // Front skyline on three landward sides; staggered second row fills gaps.
 for(let i=0;i<11;i++){
   const p=-limit+10+i*20.3,w=15+(i%3)*2.1,d=14+(i%2)*3,h=25+(i*17%29);
   tower(p,-limit-24,w,d,h,i,'north');
   for(const side of [-1,1]){
     const k=i+(side<0?3:7),z=-limit+12+i*19.3;
     tower(side*(limit+24),z,d,w,24+(k*13%33),k,side<0?'west':'east');
   }
 }
 // Far silhouettes have simple geometry; fog naturally blends them into the sky.
 for(let i=0;i<10;i++){
   const p=-limit+19+i*23.0;
   box(palette[(i+2)%palette.length],p,22+(i%3)*3,-limit-48,19,44+(i%3)*6,17);
   for(const side of [-1,1])box(palette[(i+4+(side>0?1:0))%palette.length],side*(limit+49),23+(i%4)*2.5,-limit+20+i*20,17,46+(i%4)*5,17);
 }
 // Mesh strips share the exact shoreline samples, avoiding visible cracks.
 const N=96,shore=x=>limit+24+3.2*Math.sin(x*.044)+1.65*Math.sin(x*.10+.65);
 function strip(name,a,b,color){
   const positions=[],indices=[];
   for(let i=0;i<=N;i++){
     const x=-reach+2*reach*i/N;
     const [za,ya]=a(x),[zb,yb]=b(x);
     positions.push(x,ya,za,x,yb,zb);
     if(i<N){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
   }
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
   geometry.setIndex(indices);geometry.computeVertexNormals();
   const mesh=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({color,side:THREE.DoubleSide}));
   mesh.name=name;scene.add(mesh);
 }
 const edge=x=>[shore(x),-.16];
 strip('Career City coastal dry sand',()=>[limit,groundY],x=>[shore(x)-3.3,-.10],0xe8cf9f);
 strip('Career City coastal wet sand',x=>[shore(x)-3.3,-.10],edge,0xc6bd95);
 strip('Career City coastal shallows',edge,x=>[shore(x)+9,-.16],0x65c5c6);
 strip('Career City coastal ocean',x=>[shore(x)+9,-.16],()=>[reach+140,-.16],0x318da9);
 // Low-poly white surf bands are slightly above water, not coplanar.
 for(const [i,offset] of [0.65,5.6,13.4].entries()){
   const wave=x=>shore(x)+offset+.32*Math.sin(x*.16+i);
   strip('Career City surf '+i,x=>[wave(x),-.125],x=>[wave(x)+(.22+i*.10),-.125],i===0?0xe3f1e3:0x9eddd8);
 }
 // A handful of rocks, umbrellas and palms on the sand; no dense green piles.
 for(let i=0;i<8;i++){
   const x=-91+i*25.5,z=limit+9+(i%3)*2.4;
   if(i%2===0){
     part('pole',0xa18358,x,1.08,z,.13,2.14,.13);
     part('roof',[0xe5a45c,0xdb827b,0x59a3ab][i%3],x,2.31,z,2.7,.52,2.7);
     part('round',0xf2e1c3,x,2.07,z,2.58,.10,2.58);
     box(0xd6b588,x+.7,.26,z+.8,.56,.12,1.40);
   }else{
     part('tree-trunk',0x9b7654,x,2.25,z,.32,4.5,.32);
     for(let j=0;j<7;j++)part('tree-frond',j%2?0x62996b:0x4c8860,x,4.42,z,.85,1.5,2.1,{yaw:j*Math.PI*2/7});
   }
 }
 for(let i=0;i<13;i++){
   const x=-106+i*17.4,z=shore(x)-4.6-(i%3)*.65;
   part('crown',i%2?0xb7b1a0:0x969c93,x,.19,z,.75+(i%3)*.3,.46,.68,{yaw:i*.7});
 }
}
