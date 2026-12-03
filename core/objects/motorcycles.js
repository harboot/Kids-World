// Static shared motorcycles. Local +Z points forward, Y=0 at tyre contact.
import { createStaticObjectBatch } from './static-batch.js';
export const motorcycleTypes=Object.freeze(['scooter','sport','commuter','delivery']);
const specs={
 scooter:{length:1.98,width:.73,height:1.25,r:.245,axle:.68,paint:0x549eaa},
 sport:{length:2.16,width:.79,height:1.25,r:.31,axle:.74,paint:0xc9554d},
 commuter:{length:2.05,width:.77,height:1.25,r:.30,axle:.70,paint:0x536e84},
 delivery:{length:2.10,width:.78,height:1.39,r:.28,axle:.72,paint:0xe8b85f}
};
export function motorcycleDimensions(type){
 const s=specs[type];if(!s)throw new RangeError('Unknown motorcycle: '+type);
 return {length:s.length,width:s.width,height:s.height};
}
const prefix='motorcycle-',dark=0x303a41,steel=0x9faeaf,rubber=0x242b30,light=0xffefc7,red=0xc83f43;
function profile(THREE,points,width){
 const shape=new THREE.Shape();
 points.forEach(([z,y],i)=>i?shape.lineTo(z,y):shape.moveTo(z,y));shape.closePath();
 return new THREE.ExtrudeGeometry(shape,{depth:width-.05,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:1,steps:1,curveSegments:1})
  .translate(0,0,-(width-.05)/2).rotateY(-Math.PI/2);
}
export function createMotorcycleGeometries(THREE){
 return {
  [prefix+'box']:new THREE.BoxGeometry(),
  [prefix+'wheel']:new THREE.CylinderGeometry(.5,.5,1,16).rotateZ(Math.PI/2),
  [prefix+'rod']:new THREE.CylinderGeometry(.5,.5,1,8),
  [prefix+'round']:new THREE.IcosahedronGeometry(.5,1),
  [prefix+'fender']:new THREE.TorusGeometry(.44,.065,5,14,Math.PI).rotateY(Math.PI/2),
  [prefix+'scooter']:profile(THREE,[[-.91,.43],[-.70,.78],[-.27,.81],[-.07,.53],[.28,.53],[.45,.96],[.65,.99],[.72,.65],[.39,.32],[-.65,.31]],.48),
  [prefix+'sport']:profile(THREE,[[-.85,.65],[-.60,.91],[-.24,.89],[.10,1.03],[.48,.99],[.82,.80],[.67,.51],[.16,.35],[-.38,.40]],.43),
  [prefix+'commuter']:profile(THREE,[[-.82,.65],[-.53,.83],[-.23,.80],[.02,.90],[.37,.92],[.48,.77],[.23,.62],[-.22,.53],[-.55,.55]],.30),
  [prefix+'delivery']:profile(THREE,[[-.92,.44],[-.71,.81],[-.28,.78],[-.04,.50],[.29,.50],[.46,.95],[.66,.98],[.70,.64],[.36,.33],[-.69,.32]],.44),
 };
}
export function renderMotorcycle({part,collide=()=>{}},{type='scooter',x,z,yaw=0,base=0,scale=1,color=specs[type]?.paint,collision=true}={}){
 const s=specs[type];
 if(!s||![x,z,yaw,base,scale].every(Number.isFinite)||scale<=0)throw new RangeError('Invalid motorcycle configuration');
 const c=Math.cos(yaw),n=Math.sin(yaw),r=s.r,a=s.axle;
 function p(shape,col,u,y,v,w,h,d,opts={}){
   part(prefix+shape,col,x+scale*(u*c+v*n),base+y*scale,z+scale*(-u*n+v*c),w*scale,h*scale,d*scale,{...opts,yaw:yaw+(opts.yaw??0)});
 }
 const box=(col,u,y,v,w,h,d,opts)=>p('box',col,u,y,v,w,h,d,opts);
 function link(col,u,y1,z1,y2,z2,diam){
   p('rod',col,u,(y1+y2)/2,(z1+z2)/2,diam,Math.hypot(y2-y1,z2-z1),diam,{pitch:Math.atan2(z2-z1,y2-y1)});
 }
 const tireW=type==='sport'?.18:.135;
 // Two wheels, brake discs, axle hubs and four visible spokes per side.
 for(const v of [-a,a]){
   p('wheel',rubber,0,r,v,tireW,2*r,2*r);
   for(const side of [-1,1]){
     const u=side*(tireW/2+.009);
     p('wheel',steel,u,r,v,.018,1.52*r,1.52*r);
     p('wheel',dark,u+side*.013,r,v,.014,1.33*r,1.33*r);
     for(let k=0;k<5;k++){
       const q=k*2*Math.PI/5;
       box(steel,u+side*.025,r+Math.cos(q)*r*.31,v+Math.sin(q)*r*.31,.025,.63*r,.043,{pitch:q});
     }
     p('wheel',steel,u+side*.04,r,v,.035,.32*r,.32*r);
   }
 }
 // Suspension forks and rear swingarm; body never extends to ground.
 for(const side of [-1,1]){
   link(steel,side*.12,r,a,.96,a-.23,.055);
   link(dark,side*.13,r,-a,.49,-.16,.065);
   link(steel,side*.15,r+.04,-a,.72,-a+.19,.060);
 }
 p(type,color,0,0,0,1,1,1);
 // Curved mudguards made as faceted half rings; upper tyre remains distinct.
 for(const v of [-a,a])p('fender',color,0,r+.04,v,1.50,2.15*r,2.15*r);
 const step=type==='scooter'||type==='delivery';
 if(step){
   box(dark,0,.43,.11,.43,.075,.51);
   box(dark,0,.82,-.39,.37,.12,.71,{pitch:.035});
   box(dark,0,.86,-.73,.36,.095,.22);
   box(light,0,.89,.70,.29,.17,.085);
   box(steel,0,1.02,.50,.20,.11,.22);
 }else{
   p('round',color,0,.89,.20,.43,.34,.67);
   box(dark,0,.84,-.38,.30,.10,.56,{pitch:-.09});
   box(dark,0,.91,-.73,.28,.09,.23);
   box(dark,0,.50,.02,.32,.30,.40);
   for(let k=0;k<4;k++)box(steel,0,.42+k*.055,.10,.37,.023,.29);
   for(const side of [-1,1])box(steel,side*.24,.43,-.10,.20,.05,.075);
   if(type==='sport'){
     box(color,0,.95,.56,.43,.21,.30,{pitch:-.32});
     box(0x456d81,0,1.10,.47,.34,.22,.065,{pitch:-.43});
     for(const side of [-1,1])box(light,side*.105,.89,.75,.18,.085,.055);
   }else{
     p('round',dark,0,.95,.62,.26,.25,.20);
     p('wheel',light,0,.95,.733,.035,.19,.19,{yaw:Math.PI/2});
   }
 }
 // Handlebar, grips, small instrument pod and two mirror stalks.
 link(dark,0,.90,.43,1.04,.48,.065);
 box(steel,0,1.065,.45,.58,.045,.05);
 for(const side of [-1,1]){
   box(dark,side*.32,1.065,.45,.14,.063,.063);
   box(steel,side*.27,1.06,.51,.11,.026,.09);
   box(steel,side*.28,1.13,.48,.038,.16,.035,{roll:-side*.40});
   box(dark,side*.34,1.205,.47,.14,.074,.075);
   box(0x7896a0,side*.34,1.205,.425,.11,.053,.016);
 }
 box(dark,0,1.068,.34,.20,.10,.15);
 box(0x77979e,0,1.127,.34,.15,.025,.10);
 box(red,0,.68,-.91,.23,.095,.065);
 box(light,0,.55,-.95,.18,.10,.03);
 // Exhaust, footrests and kickstand.
 link(steel,.23,.39,-.19,.47,-.80,.10);
 box(dark,.23,.47,-.83,.085,.085,.05);
 link(dark,-.17,.42,-.15,.05,-.32,.045);
 box(dark,-.22,.045,-.32,.12,.035,.11);
 if(type==='delivery'){
   box(steel,0,.88,-.75,.48,.075,.55);
   box(color,0,1.10,-.71,.58,.42,.56);
   box(dark,0,1.33,-.71,.60,.075,.58);
   box(0xf1e4ba,0,1.16,-1.003,.43,.095,.025);
   box(steel,0,1.07,-1.026,.13,.055,.028);
 }
 if(collision){
   const w=s.width*scale,l=s.length*scale;
   collide(x,z,Math.abs(c)*w+Math.abs(n)*l,Math.abs(n)*w+Math.abs(c)*l,base+s.height*scale);
 }
}
export function createMotorcycleBatch(THREE,scene,{collide=()=>{},cellSize=32}={}){
 return createStaticObjectBatch(THREE,scene,{collide,cellSize,name:'Shared motorcycle',
   createGeometries:createMotorcycleGeometries,render:renderMotorcycle,
   validate({type='scooter',x,z,yaw=0,base=0,scale=1}){
     if(!motorcycleTypes.includes(type)||![x,z,yaw,base,scale].every(Number.isFinite)||scale<=0)throw new RangeError('Invalid motorcycle configuration');
   }
 });
}
