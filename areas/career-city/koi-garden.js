import { koiGarden as g } from './layout.js';
import { renderFlower, renderShrub, renderGrass } from '../../core/objects/vegetation.js';
import { addBench } from './props.js';

const circle=Math.PI*2, waterY=.35;
export function bridgeHeight(z){
 const t=Math.abs(z-g.z)/g.bridgeHalfLength;
 return t>=1?0:.58*Math.cos(t*Math.PI/2);
}
export function gardenGround(x,z){
 return Math.abs(x-g.x)<=g.bridgeHalfWidth?bridgeHeight(z):0;
}
export function gardenBlocks(x,z,radius){
 const u=Math.abs(x-g.x),v=Math.abs(z-g.z);
 if(u<=g.bridgeHalfWidth-radius && v<=g.bridgeHalfLength+.15)return false;
 return Math.hypot(u/(g.rx+radius+.16),v/(g.rz+radius+.16))<1;
}
export function addKoiGarden(THREE,scene,city,{reducedMotion=()=>false}={}){
 const {part,collide}=city,{x,z,rx,rz,bridgeHalfLength:L,bridgeHalfWidth:W}=g;
 const stone=0xa99b82,wood=0xa7754b,rail=0x70553f;
 const plane=(color,u,v,w,d,y=.058)=>part('plane',color,x+u,y,z+v,w,d,1);
 plane(0x94b873,0,0,g.width,g.depth,.025);
 plane(0xe0cfaa,0,-4.32,g.width-1.0,1.35,.062);
 plane(0xe0cfaa,0,4.32,g.width-1.0,1.35,.062);
 for(const side of [-1,1])plane(0xe0cfaa,side*7.65,0,1.35,7.4,.061);
 plane(0xe0cfaa,8.3,3.0,3.5,1.35,.065);
 // Raised shallow basin on flat ground; transparent water reveals fish.
 const basin=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,48),new THREE.MeshLambertMaterial({color:0x427d78}));
 basin.name='Koi pond basin';basin.position.set(x,.055,z);basin.scale.set(rx,.10,rz);scene.add(basin);
 const water=new THREE.Mesh(new THREE.CircleGeometry(1,64).rotateX(-Math.PI/2),
   new THREE.MeshPhongMaterial({color:0x64bfcc,transparent:true,opacity:.44,depthWrite:false,shininess:75}));
 water.name='Koi pond transparent water';water.position.set(x,waterY,z);water.scale.set(rx,1,rz);water.renderOrder=2;scene.add(water);
 for(let i=0;i<48;i++){
   const a=i*circle/48,u=Math.cos(a)*rx,v=Math.sin(a)*rz;
   if(Math.abs(u)<W+.17)continue;
   part('crown',[stone,0xbeb4a1,0x8d968b][i%3],x+u,.23,z+v,.75,.46+.035*(i%3),.64,{yaw:a});
 }
 const vertices=[],indices=[],n=36;
 for(let i=0;i<=n;i++){
   const v=-L+2*L*i/n,h=bridgeHeight(z+v);
   vertices.push(x-W,h+.012,z+v,x+W,h+.012,z+v);
   if(i<n){const a=i*2;indices.push(a,a+2,a+1,a+1,a+2,a+3);}
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 const deck=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({color:wood,side:THREE.DoubleSide}));
 deck.name='Walkable koi garden bridge';scene.add(deck);
 for(let i=0;i<n;i++){
   const v=-L+(i+.5)*2*L/n,h=bridgeHeight(z+v),pitch=-Math.atan2(bridgeHeight(z+v+.05)-bridgeHeight(z+v-.05),.10);
   part('box',i%3?0xc59462:0xb88656,x,h+.035,z+v,2*W-.035,.032,2*L/n-.018,{pitch});
 }
 for(const side of [-1,1]){
   const u=side*(W+.035);
   for(let i=0;i<=8;i++){
     const v=-L+.48+(2*L-.96)*i/8,h=bridgeHeight(z+v);
     part('box',rail,x+u,h+.46,z+v,.13,.90,.13);
     part('box',0xd1aa74,x+u,h+.94,z+v,.17,.09,.17);
     if(i<8){
       const next=v+(2*L-.96)/8,h2=bridgeHeight(z+next),pitch=-Math.atan2(h2-h,next-v);
       for(const level of [.40,.86])part('box',rail,x+u,(h+h2)/2+level,z+(v+next)/2,.085,.075,Math.hypot(next-v,h2-h),{pitch});
     }
   }
   collide(x+u,z,.13,2*L-.96,1.54);
   collide(x+side*3.02,z,2.7,3.15,1.10);
 }
 for(const side of [-1,1]){
   for(const v of [-2.1,2.1]){
     const bx=x+side*6.65,bz=z+v;
     part('round',0xb8a487,bx,.125,bz,1.35,.23,1.35);
     part('round',0x806747,bx,.245,bz,1.19,.035,1.19);
     collide(bx,bz,1.35,1.35,.26);
     renderShrub({part},{x:bx,z:bz,base:.27,size:.62,species:'flowering',variant:side+3});
     for(let i=0;i<5;i++){
       const a=i*circle/5;
       renderFlower({part},{x:bx+Math.cos(a)*.43,z:bz+Math.sin(a)*.43,base:.27,size:.36,
         species:['tulip','daisy','lavender','rose','wildflower'][i],variant:i});
     }
   }
   addBench(city,x+side*4.7,z+3.65);
   for(const v of [-4.5,4.5]){
     const u=side*2.7;
     part('box',rail,x+u,.36,z+v,.12,.72,.12);
     part('box',0xffe4ad,x+u,.79,z+v,.23,.22,.23);
     part('roof',rail,x+u,.97,z+v,.32,.15,.32);
     collide(x+u,z+v,.24,.24,1.04);
   }
   for(let j=0;j<4;j++)renderGrass({part},{x:x+side*(4.9+j*.32),z:z-3.4,size:.24+j*.035,species:'ornamental',variant:j});
 }
 for(let i=0;i<6;i++){
   const a=i*circle/6+.3,u=Math.cos(a)*rx*.79,v=Math.sin(a)*rz*.72;
   if(Math.abs(u)<W+.35)continue;
   part('round',0x508d50,x+u,waterY+.026,z+v,.47,.035,.44,{yaw:a});
   if(i%2===0)part('crown',0xf2b1bd,x+u,waterY+.095,z+v,.19,.14,.19);
 }
 const root=new THREE.Group();root.name='Koi pond fish';scene.add(root);
 const bodyGeo=new THREE.SphereGeometry(1,10,6),finGeo=new THREE.ConeGeometry(1,1,4);
 const mats=[0xf5ede0,0xe78942,0xe0c45d,0xe9b2a2].map(color=>new THREE.MeshLambertMaterial({color}));
 const spot=new THREE.MeshLambertMaterial({color:0xd6593c}),dark=new THREE.MeshLambertMaterial({color:0x30363a});
 const fish=[];
 function piece(parent,geo,mat,u,y,v,w,h,d){
   const m=new THREE.Mesh(geo,mat);m.position.set(u,y,v);m.scale.set(w,h,d);parent.add(m);return m;
 }
 for(let i=0;i<8;i++){
   const f=new THREE.Group();root.add(f);const m=mats[i%4];
   piece(f,bodyGeo,m,0,0,0,.092,.064,.245);
   piece(f,bodyGeo,spot,.013,.043,-.036,.081,.025,.085);
   for(const side of [-1,1]){
     piece(f,bodyGeo,dark,side*.065,.018,.155,.015,.015,.015);
     piece(f,bodyGeo,m,side*.088,-.018,-.025,.082,.021,.075);
   }
   const tail=new THREE.Group();tail.position.z=-.20;f.add(tail);
   const fin=piece(tail,finGeo,m,0,0,-.085,.105,.19,.023);fin.rotation.x=Math.PI/2;
   fish.push({f,tail,i});
 }
 let elapsed=0;
 function pose(){
   for(const {f,tail,i} of fish){
     const a=elapsed*(.28+i*.021)+i*circle/8,rx2=rx*(.52+(i%3)*.11),rz2=rz*(.46+(i%3)*.11);
     f.position.set(x+Math.cos(a)*rx2,.207+(i%2)*.035,z+Math.sin(a)*rz2);
     f.rotation.y=Math.atan2(-Math.sin(a)*rx2,Math.cos(a)*rz2);
     tail.rotation.y=Math.sin(elapsed*7+i)*.30;
   }
 }
 pose();
 return {getGroundHeight:gardenGround,blocksGround:gardenBlocks,update(dt,p){
   if(!Number.isFinite(dt)||dt<=0||reducedMotion?.()||(p&&Math.hypot(p.x-x,p.z-z)>65))return;
   elapsed+=dt;pose();
 },reset(){elapsed=0;pose();}};
}
