import { koiGarden as g } from './layout.js';
import { renderFlower, renderShrub, renderGrass } from '../../core/objects/vegetation.js';
import { renderTree } from '../../core/objects/trees.js';
import { addBench } from './props.js';

const circle=Math.PI*2, waterY=.30, count=80, rimClearance=.40;

// A gently lobed, asymmetric shoreline. Rendering and collision share these samples.
export function pondPoint(a){
 const r=1+.095*Math.cos(3*a+.5)+.055*Math.sin(2*a-.4)+.035*Math.sin(5*a);
 return [g.rx*r*Math.cos(a),g.rz*r*Math.sin(a)];
}
const outline=Array.from({length:count},(_,i)=>pondPoint(i*circle/count));
function shoreOffset(i,offset){
 const p=outline[i],a=outline[(i+count-1)%count],b=outline[(i+1)%count];
 const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
 return [p[0]+offset*dz/len,p[1]-offset*dx/len];
}
export function pondContains(x,z,margin=0){
 const u=x-g.x,v=z-g.z;
 let inside=false,min=Infinity;
 for(let i=0,j=count-1;i<count;j=i++){
   const [ax,az]=outline[j],[bx,bz]=outline[i];
   if((az>v)!==(bz>v)&&u<(bx-ax)*(v-az)/(bz-az)+ax)inside=!inside;
   const dx=bx-ax,dz=bz-az;
   const t=Math.max(0,Math.min(1,((u-ax)*dx+(v-az)*dz)/(dx*dx+dz*dz)));
   min=Math.min(min,Math.hypot(u-ax-t*dx,v-az-t*dz));
 }
 return inside||min<=margin;
}
export function bridgeHeight(z){
 const t=Math.abs(z-g.z)/g.bridgeHalfLength;
 return t>=1?0:1.18*Math.cos(t*Math.PI/2);
}
export function gardenGround(x,z){
 return Math.abs(x-g.x)<=g.bridgeHalfWidth?bridgeHeight(z):0;
}
export function gardenBlocks(x,z,radius=0){
 if(Math.abs(x-g.x)<=g.bridgeHalfWidth-radius&&Math.abs(z-g.z)<=g.bridgeHalfLength+.15)return false;
 return pondContains(x,z,radius+rimClearance);
}

export function addKoiGarden(THREE,scene,city,{reducedMotion=()=>false}={}){
 const {part,collide}=city,{x,z,rx,rz,bridgeHalfLength:L,bridgeHalfWidth:W}=g;
 const stone=0xa99b82,wood=0xa7754b,rail=0x70553f;
 const plane=(color,u,v,w,d,y=.058)=>part('plane',color,x+u,y,z+v,w,d,1);
 plane(0x94b873,0,0,g.width,g.depth,.025);
 function mesh(name,vertices,indices,material,order=0){
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
   geometry.setIndex(indices);geometry.computeVertexNormals();
   const m=new THREE.Mesh(geometry,material);
   m.name=name;m.renderOrder=order;scene.add(m);return m;
 }
 const lambert=color=>new THREE.MeshLambertMaterial({color,side:THREE.DoubleSide});
 function disk(name,points,y,material,order=0){
   const vertices=[x,y,z],indices=[];
   for(const [u,v] of points)vertices.push(x+u,y,z+v);
   for(let i=0;i<points.length;i++)indices.push(0,(i+1)%points.length+1,i+1);
   return mesh(name,vertices,indices,material,order);
 }
 function strip(name,inner,outer,y0,y1,color,closed=true){
   const vertices=[],indices=[];
   for(let i=0;i<inner.length;i++){
     vertices.push(x+inner[i][0],y0,z+inner[i][1],x+outer[i][0],y1,z+outer[i][1]);
     if(closed||i<inner.length-1){
       const a=i*2,b=((i+1)%inner.length)*2;indices.push(a,b,a+1,a+1,b,b+1);
     }
   }
   return mesh(name,vertices,indices,lambert(color));
 }
 // Solid tinted bed below transparent water; no intersecting flat water layers.
 disk('Koi pond basin',outline,.105,lambert(0x428e8c));
 disk('Koi pond transparent water',outline,waterY,
   new THREE.MeshPhongMaterial({color:0x59bdcf,transparent:true,opacity:.52,depthWrite:false,shininess:85,side:THREE.DoubleSide}),2);
 strip('Koi pond stone edge',outline,outline.map((_,i)=>shoreOffset(i,.32)),.27,.24,0xb5a68a);
 strip('Koi pond retaining wall',outline,outline,.105,.27,0x788e84);
 // The loop follows the shoreline and leaves a clear walking corridor.
 strip('Koi garden curved loop',outline.map((_,i)=>shoreOffset(i,.74)),
   outline.map((_,i)=>shoreOffset(i,2.23)),.068,.068,0xe0cfaa);
 function ribbon(name,coords,width){
   const curve=new THREE.CatmullRomCurve3(coords.map(([u,v])=>new THREE.Vector3(u,0,v)));
   const left=[],right=[];
   for(let i=0;i<=28;i++){
     const p=curve.getPoint(i/28),t=curve.getTangent(i/28);
     left.push([p.x+t.z*width/2,p.z-t.x*width/2]);
     right.push([p.x-t.z*width/2,p.z+t.x*width/2]);
   }
   strip(name,left,right,.081,.081,0xe0cfaa,false);
 }
 ribbon('Koi garden west entrance',[[-17.2,-.23],[-14.6,-.16],[-10.4,.1]],1.75);
 ribbon('Koi garden east entrance',[[11.0,1.35],[13.3,2.0],[15,3]],1.65);
 // Vehicle routes must stay outside the pond; player traversal uses the bridge exception.
 collide(x,z,2*(rx*1.20+rimClearance),2*(rz*1.20+rimClearance),1.4,()=>false,
   box=>pondContains(box.x,box.z,Math.hypot(box.width,box.depth)/2+rimClearance));
 for(let i=0;i<count;i++){
   const a=i*circle/count,[u,v]=shoreOffset(i,.12);
   if(Math.abs(u)<W+.40)continue;
   if(i%2===0||Math.abs(u)>rx*.73)part('crown',[stone,0xbeb4a1,0x8d968b][i%3],x+u,.25,z+v,
     .60+.12*(i%3),.37+.035*(i%3),.55,{yaw:a});
 }
 const vertices=[],indices=[],n=48;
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
   for(let i=0;i<=12;i++){
     const v=-L+.48+(2*L-.96)*i/12,h=bridgeHeight(z+v);
     part('box',rail,x+u,h+.46,z+v,.13,.90,.13);
     part('box',0xd1aa74,x+u,h+.94,z+v,.17,.09,.17);
     if(i<12){
       const next=v+(2*L-.96)/12,h2=bridgeHeight(z+next),pitch=-Math.atan2(h2-h,next-v);
       for(const level of [.40,.86])part('box',rail,x+u,(h+h2)/2+level,z+(v+next)/2,.085,.075,Math.hypot(next-v,h2-h),{pitch});
     }
   }
   collide(x+u,z,.13,2*L-.96,1.54);
 }

 // Four substantial planted islands frame both entrances instead of empty lawn.
 const beds=[
   [-14.25,-3.55,3.9,3.5,'oak',3.5],
   [-14.25,3.65,4.1,3.6,'cherry',3.3],
   [14.35,-3.7,4.4,3.8,'cherry',3.5],
   [16.55,3.85,1.55,3.1,'cypress',3.0],
   [15.75,-.65,2.2,2.0,'cypress',2.75],
 ];
 const flowers=['tulip','daisy','lavender','rose','wildflower'];
 for(const [k,[u,v,w,d,species,size]] of beds.entries()){
   const bx=x+u,bz=z+v;
   part('round',0xb1ac82,bx,.065,bz,w,.13,d);
   part('round',0x688b4c,bx,.139,bz,w-.24,.018,d-.24);
   renderTree(city,bx,bz,size,k,.15,species,{planter:true});
   // The clustered flower border is inside each bed, not on the walkway.
   const n=w>3?17:8;
   for(let i=0;i<n;i++){
     const a=i*circle/n+k*.27;
     const px=bx+Math.cos(a)*(w*.37),pz=bz+Math.sin(a)*(d*.37);
     renderFlower({part},{x:px,z:pz,base:.15,size:.30+.085*(i%3),species:flowers[(k+i)%5],variant:k*11+i,yaw:a});
     if(i%4===0)renderGrass({part},{x:px-.08,z:pz+.08,base:.15,size:.26,species:'ornamental',variant:i});
   }
 }
 // Sculpted flower drifts and low hedges on the wider east and west margins.
 for(const [k,[u,v,w,d]] of [
   [-15.65,-1.85,2.1,.92],[-15.55,1.8,2.3,.92],
   [13.15,-.5,2.0,1.5],[11.9,4.65,2.2,1.25],
   [-9.8,-4.7,2.4,1.0],[-9.8,4.75,2.4,1.0],
 ].entries()){
   const bx=x+u,bz=z+v;
   // Do not add a planting island if it conflicts with the pond or the loop.
   const nearest=Math.min(...outline.map(([a,b])=>Math.hypot(a-u,b-v)));
   if(pondContains(bx,bz)||nearest<2.3+Math.hypot(w,d)/2)continue;
   part('round',0x8c7754,bx,.075,bz,w,.12,d);
   part('round',0x658b49,bx,.142,bz,w-.12,.018,d-.12);
   for(let i=0;i<9;i++){
     const a=i*2.399963;
     renderFlower({part},{x:bx+Math.cos(a)*w*.32,z:bz+Math.sin(a)*d*.30,base:.15,size:.27+.08*(i%3),species:flowers[(k+i)%5],variant:k+i});
   }
 }
 for(const [k,[u,v,len]] of [[-16.3,-5.8,2.2],[-16.3,5.8,2.2],[14.7,-5.8,3.2],[16.45,5.8,1.3]].entries()){
   for(let i=0;i<Math.ceil(len/.5);i++){
     const px=x+u+(i-(Math.ceil(len/.5)-1)/2)*.50,pz=z+v;
     renderShrub({part},{x:px,z:pz,size:.58,species:'round',variant:k+i});
     if(i%2===0)renderGrass({part},{x:px,z:pz+.38,size:.27,species:'ornamental',variant:i});
   }
   collide(x+u,z+v,len,.58,.55);
 }
 // Seats sit beyond the loop on the open corners rather than across paths.
 addBench(city,x-11.4,z-5.3);
 addBench(city,x+11.2,z+5.35);
 for(const [k,[u,v]] of [[-11.7,4.85],[12.2,-4.7],[-16.5,2.0],[16.4,-2.1]].entries()){
   part('crown',0xb2ac99,x+u,.19,z+v,.65,.38,.54,{yaw:k*.7});
   renderGrass({part},{x:x+u+.36,z:z+v,size:.33,species:'ornamental',variant:k});
 }
 // Lamps stay outside the rail and the bridge landing clearance.
 for(const side of [-1,1])for(const v of [-5.4,5.4]){
   const u=side*2.15;
   part('box',rail,x+u,.36,z+v,.12,.72,.12);
   part('box',0xffe4ad,x+u,.79,z+v,.23,.22,.23);
   part('roof',rail,x+u,.97,z+v,.32,.15,.32);
   collide(x+u,z+v,.24,.24,1.04);
 }
 for(let i=0;i<12;i++){
   const a=i*circle/12+.3,[u,v]=pondPoint(a);
   if(Math.abs(u*.80)<W+.55)continue;
   part('round',0x508d50,x+u*.80,waterY+.026,z+v*.80,.55,.035,.49,{yaw:a});
   if(i%2===0)part('crown',0xf2b1bd,x+u*.80,waterY+.095,z+v*.80,.23,.14,.23);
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
     f.position.set(x+Math.cos(a)*rx2,.19+(i%2)*.025,z+Math.sin(a)*rz2);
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
