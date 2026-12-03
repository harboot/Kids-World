import { curb } from './streets.js';
import { worldPoint } from './layout.js';
import { hospitalDeck } from './hospital.js';
import { renderCivilianCar } from '../../core/objects/civilian-cars.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';

export const hospitalVisitorParking=Object.freeze([
 {x:4.4,z:8.8,type:'sedan',color:0x6b91b8},
 {x:7.4,z:8.8,type:'hatchback',color:0xe5b14b},
 {x:10.4,z:8.8,type:'mpv',color:0xdce3de},
]);
const navy=0x344f60,teal=0x398a90,wood=0xb18c63,steel=0x9aafb0;

export function addHospitalDecor(THREE,scene,city,lot,reducedMotion=()=>false){
 const {part,collide}=city,box=(c,x,y,z,w,h,d,opts)=>part('box',c,x,y,z,w,h,d,opts);
 // Parking fits entirely inside the eastern apron, outside pedestrian
 // entrance and ambulance driveway. No new vehicle interactions.
 part('plane',0x596b75,7.4,curb+.032,8.8,9.2,5.7,1);
 for(const x of [2.9,5.9,8.9,11.9])part('plane',0xf2e8ce,x,curb+.040,8.8,.075,5.55,1);
 part('plane',0xf2e8ce,7.4,curb+.041,6.04,9,.075,1);
 for(const p of hospitalVisitorParking)renderCivilianCar(city,{...p,base:curb,yaw:0});
 // Framed abstract landscapes, with distinct layered shapes and no lettering.
 function artwork(x,y,z,yaw,w,h,variant){
   const c=Math.cos(yaw),s=Math.sin(yaw);
   const p=(shape,color,u,v,d,a,b,e,opts={})=>part(shape,color,x+c*u+s*d,y+v,z-s*u+c*d,a,b,e,{yaw,...opts});
   p('box',wood,0,0,0,w,h,.10);
   p('box',0xf1e6cb,0,0,.066,w-.12,h-.12,.035);
   p('box',variant%2?0xacc9cc:0x8db6cf,0,.04,.09,w-.24,h-.24,.025);
   p('round',0xf2c363,w*.25,h*.23,.119,h*.24,.035,h*.24,{pitch:Math.PI/2});
   // Low-poly stepped hills on the image, in two contrasting depth layers.
   for(const [i,k] of [-.30,-.10,.12,.30].entries()){
     p('box',[0x527d83,0x719b8a,0x568b92,0x84aa97][(i+variant)%4],w*k,-h*.18,.119,w*.23,h*(.27+.075*(i%3)),.025);
   }
   p('box',variant%2?0x719e99:0x4f879b,0,-h*.32,.14,w-.24,h*.18,.025);
 }
 artwork(-3.40,2.35,-8.55,Math.PI/2,2.0,1.22,0);
 artwork(4.60,2.35,-9.40,-Math.PI/2,2.0,1.22,1);
 artwork(-6.30,2.45,-.15,Math.PI/2,1.65,1.12,2);
 for(const side of [-1,1])for(const [i,z] of [-8.65,.90].entries())
   artwork(side*3.35,hospitalDeck+2.27,z,-side*Math.PI/2,1.75,1.18,i+(side>0?1:0));
 // Additional pictures inside the wards against the outer side walls.
 artwork(-11.60,hospitalDeck+2.30,-7.15,Math.PI/2,1.5,1.1,1);
 artwork(11.60,hospitalDeck+2.30,-7.15,-Math.PI/2,1.5,1.1,2);
 // Analog clocks without numerals, mounted away from doorways.
 function clock(x,y,z,yaw){
   const c=Math.cos(yaw),s=Math.sin(yaw);
   const p=(shape,color,u,v,d,w,h,dep,opts={})=>part(shape,color,x+c*u+s*d,y+v,z-s*u+c*d,w,h,dep,{yaw,...opts});
   p('round',navy,0,0,0,.55,.10,.55,{pitch:Math.PI/2});
   p('round',0xf4eddb,0,0,.065,.47,.035,.47,{pitch:Math.PI/2});
   for(let i=0;i<12;i++){const a=i*Math.PI/6;p('box',navy,.195*Math.sin(a),.195*Math.cos(a),.09,.025,.043,.015,{roll:-a});}
   p('box',navy,0,.065,.105,.025,.13,.018);
   p('box',navy,.065,-.038,.108,.025,.15,.018,{roll:-2.10});
 }
 clock(8.9,2.60,-3.20,0);
 clock(-3.35,hospitalDeck+2.85,-3.30,Math.PI/2);
 // Magazine stand and low table against the waiting-room partition.
 box(navy,5.23,curb+.45,-2.92,.72,.90,.42);
 for(let i=0;i<3;i++){
   box(wood,5.23,curb+.24+i*.26,-2.67,.68,.065,.10);
   for(let j=0;j<3;j++)box([0x8fb5c0,0xe0b366,0xb98896][(i+j)%3],5.23+(j-1)*.19,curb+.36+i*.26,-2.69,.16,.22,.045,{pitch:-.18});
 }
 collide(5.23,-2.92,.74,.48,curb+.90);
 // Wall-backed 4.1 m aquarium. Its only collision is the cabinet footprint;
 // no door, corridor or bench is crossed. All animated meshes created once.
 const tank=new THREE.Group();tank.name='Hospital wall aquarium';
 const [wx,wz]=worldPoint(lot,11.08,.05);tank.position.set(wx,curb,wz);tank.rotation.y=lot.yaw-Math.PI/2;scene.add(tank);
 const cube=new THREE.BoxGeometry(),sphere=new THREE.SphereGeometry(1,12,8),tailGeo=new THREE.ConeGeometry(1,1,3).rotateZ(Math.PI/2);
 const materials=new Map();
 const mat=color=>{if(!materials.has(color))materials.set(color,new THREE.MeshLambertMaterial({color,flatShading:true}));return materials.get(color);};
 const glass=new THREE.MeshLambertMaterial({color:0xaadce6,transparent:true,opacity:.18,depthWrite:false});
 function mesh(parent,geo,material,x,y,z,w,h,d){
   const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
 }
 const b=(p,c,x,y,z,w,h,d)=>mesh(p,cube,mat(c),x,y,z,w,h,d);
 b(tank,navy,0,.39,0,4.12,.78,1.0);
 for(const x of [-1.35,0,1.35]){b(tank,wood,x,.42,.512,1.27,.59,.045);b(tank,steel,x+.42,.46,.545,.13,.045,.035);}
 b(tank,0x3e899a,0,1.52,-.45,4.04,1.48,.075);
 b(tank,0xceb98c,0,.82,0,4.04,.10,.90);
 b(tank,navy,0,2.32,0,4.16,.14,1.03);
 b(tank,0xe6f1df,0,2.23,0,3.86,.045,.62);
 for(const x of [-2.03,2.03]){
   b(tank,navy,x,1.53,.45,.085,1.44,.085);
   mesh(tank,cube,glass,x,1.53,0,.048,1.43,.86);
 }
 mesh(tank,cube,glass,0,1.53,.462,4.02,1.43,.046);
 b(tank,navy,0,.84,.49,4.12,.075,.08);
 for(let i=0;i<13;i++){
   const x=-1.8+(i%7)*.58,z=-.27+Math.floor(i/7)*.33;
   mesh(tank,sphere,mat([0x847e6b,0xad9c7f,0x8caa9d][i%3]),x,.90,z,.12+.035*(i%3),.075,.13);
 }
 for(const x of [-1.65,-.72,.65,1.55])for(let i=0;i<5;i++){
   const m=mesh(tank,sphere,mat(i%2?0x527b5c:0x70ac78),x+(i-2)*.07,1.09+.035*i,-.22,.065,.28+.025*i,.045);
   m.rotation.z=(i-2)*.18;
 }
 const school=new THREE.Group();school.name='Hospital aquarium fish';tank.add(school);
 const fish=[];
 for(let i=0;i<8;i++){
   const root=new THREE.Group();school.add(root);
   const color=[0xe6a64e,0xe8eee0,0x4eacd0,0xe58062][i%4];
   mesh(root,sphere,mat(color),0,0,0,.17,.095,.065);
   const tail=mesh(root,tailGeo,mat(color),-.20,0,0,.12,.105,.055);
   mesh(root,sphere,mat(navy),.102,.025,.052,.022,.022,.015);
   mesh(root,sphere,mat(navy),.102,.025,-.052,.022,.022,.015);
   fish.push({root,tail});
 }
 collide(11.08,.05,1.06,4.18,curb+2.39);
 let time=0;const gate=createAnimationDistanceGate();
 function pose(){
   fish.forEach(({root,tail},i)=>{
     const a=time*(.37+i*.018)+i*2.399;
     root.position.set(1.58*Math.sin(a),1.25+(i%3)*.29+.075*Math.sin(a*2+i),.26*Math.cos(a));
     root.rotation.y=Math.atan2(.26*Math.sin(a),1.58*Math.cos(a));
     tail.rotation.y=.37*Math.sin(time*7+i);
   });
 }
 function reset(){time=0;gate(0,null,null,true);pose();}
 reset();
 return {reset,update(dt,viewer){
   if(!Number.isFinite(dt)||dt<=0||reducedMotion())return;
   time+=dt;if(gate(dt,viewer,tank.position))pose();
 }};
}
