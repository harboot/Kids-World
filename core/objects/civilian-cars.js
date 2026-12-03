// Shared static civilian cars. +Z is the front, Y=0 is the ground contact.
// Dimensions are metres; model geometry is shared by type, paint by instance.
import { createStaticObjectBatch } from './static-batch.js';

export const civilianCarTypes=Object.freeze(['sedan','hatchback','suv','mpv','pickup','coupe','crossover','station-wagon','van','convertible']);
const specs={
 // length, width, lower body top, wheel radius, cabin rear base/front base,
 // roof rear/front, total height, default paint
 sedan:         [4.35,1.78,.92,.31,-.27,.24,-.15,.075,1.48,0xd9574e],
 hatchback:     [3.70,1.72,.94,.30,-.43,.25,-.37,.10,1.48,0xf4be40],
 suv:           [4.62,1.94,1.10,.37,-.42,.25,-.35,.12,1.80,0x467fc1],
 mpv:           [4.64,1.86,.99,.32,-.44,.34,-.38,.17,1.75,0xecece4],
 pickup:        [4.82,1.94,1.05,.36,-.12,.29,-.095,.12,1.74,0xc95d4d],
 coupe:         [4.25,1.82,.87,.31,-.31,.25,-.15,.045,1.31,0x6eb956],
 crossover:     [4.16,1.83,.99,.34,-.40,.24,-.26,.09,1.61,0x818c9a],
 'station-wagon':[4.62,1.80,.93,.32,-.44,.24,-.36,.10,1.49,0xe9b548],
 van:           [4.78,1.96,1.09,.34,-.46,.39,-.43,.27,1.96,0xd86e50],
 convertible:   [4.02,1.80,.85,.31,-.25,.25,.00,.11,1.44,0x489bc8],
};
export function civilianCarDimensions(type){
 const s=specs[type];if(!s)throw new RangeError('Unknown civilian car: '+type);
 return {length:s[0],width:s[1],height:s[8],wheelRadius:s[3]};
}
const tire=0x293139,rim=0xc0c9c8,glass=0x385b6b,trim=0x35434b,light=0xfff2cf,tail=0xc43f42;
const prefix='civilian-car-';
function profileGeometry(THREE,points,width,bevel=.035){
 const shape=new THREE.Shape();
 points.forEach(([z,y],i)=>i?shape.lineTo(z,y):shape.moveTo(z,y));shape.closePath();
 const geo=new THREE.ExtrudeGeometry(shape,{depth:width-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:1,steps:1});
 geo.translate(0,0,-(width-2*bevel)/2);
 geo.rotateY(-Math.PI/2); // shape x maps to world +Z
 geo.computeBoundingBox();return geo;
}
function bodyProfile(s,type){
 const [L,W,B,R]=s,half=L/2,low=R*.70,arch=R+.075;
 const a=L*.285,points=[[-half+.07,low]];
 // Wheel arch cutouts follow the upper tyre outline, not a solid box over the tyres.
 for(const z of [-a,a]){
   points.push([z-arch,low],[z-arch,R]);
   for(let i=1;i<=7;i++){
     const angle=Math.PI-Math.PI*i/7;
     points.push([z+arch*Math.cos(angle),R+arch*Math.sin(angle)]);
   }
   points.push([z+arch,low]);
 }
 points.push([half-.07,low],[half-.035,B*.66],[half-.11,B*.90],
  [half-.40,B],[L*.24,B+.018],[-L*.22,B+.018],[-half+.24,B*.98],
  [-half+.06,type==='van'?B*.97:B*.84],[-half+.035,B*.63]);
 return points;
}
export function createCivilianCarGeometries(THREE){
 const shapes={
  [prefix+'box']:new THREE.BoxGeometry(),
  [prefix+'wheel']:new THREE.CylinderGeometry(.5,.5,1,16).rotateZ(Math.PI/2),
 };
 for(const type of civilianCarTypes){
   const s=specs[type],[L,W,B,R,rb,fb,rr,rf,H]=s;
   shapes[prefix+'body-'+type]=profileGeometry(THREE,bodyProfile(s,type),W*.95,.035);
   if(type!=='convertible'){
     const q=B+.015;
     shapes[prefix+'cabin-'+type]=profileGeometry(THREE,[
       [rb*L,q],[fb*L,q],[rf*L,H-.10],[rr*L,H-.10],
     ],W*.82,.027);
   }
 }
 return shapes;
}
export function renderCivilianCar({part,collide=()=>{}},{type='sedan',x,z,yaw=0,base=0,scale=1,color=specs[type]?.[9],collision=true}={}){
 const s=specs[type];if(!s||![x,z,yaw,base,scale].every(Number.isFinite)||scale<=0)throw new RangeError('Invalid civilian car configuration');
 const [L,W,B,R,rb,fb,rr,rf,H]=s,c=Math.cos(yaw),n=Math.sin(yaw);
 function p(shape,col,u,y,v,w,h,d,opts={}){
   part(prefix+shape,col,x+scale*(u*c+v*n),base+scale*y,z+scale*(-u*n+v*c),w*scale,h*scale,d*scale,{...opts,yaw:yaw+(opts.yaw??0)});
 }
 const box=(col,u,y,v,w,h,d,opts)=>p('box',col,u,y,v,w,h,d,opts);
 p('body-'+type,color,0,0,0,1,1,1);
 // Wheels, hubcaps and visible dark sidewall; axle spacing matches wheel arches.
 const ax=L*.285,sideW=W*.49;
 for(const side of [-1,1]){
   for(const v of [-ax,ax]){
     p('wheel',tire,side*(sideW-.018),R,v,.225,2*R,2*R);
     p('wheel',rim,side*(sideW+.102),R,v,.018,R*1.23,R*1.23);
     p('wheel',trim,side*(sideW+.116),R,v,.012,R*.34,R*.34);
     for(let k=0;k<5;k++){
       const a=k*Math.PI*2/5;
       box(0xe2e8e5,side*(sideW+.119),R+Math.cos(a)*R*.39,v+Math.sin(a)*R*.39,.012,.055,.055,{roll:0});
     }
   }
   // Dark rocker trim and a fine door seam stay outside the body face.
   box(trim,side*(W*.478+.018),R*.90,0,.045,.065,Math.max(.30,2*(ax-R-.12)));
   const doors=type==='coupe'||type==='convertible'||type==='pickup'?1:2;
   for(let i=0;i<doors;i++){
     const v=doors===1?.035*L:(i===0?.07:-.15)*L;
     box(trim,side*(W*.478+.025),B*.79,v,.025,.035,.16);
     const seam=v-.20;
     box(trim,side*(W*.478+.022),B*.81,seam,.016,.22,.018);
   }
   // Colour-matched mirror housing and dark inset mirror.
   box(trim,side*(W*.46),B+.13,L*.205,.16,.065,.10);
   box(color,side*(W*.55),B+.15,L*.205,.17,.12,.21);
   box(glass,side*(W*.55),B+.15,L*.205-.115,.13,.075,.018);
   // Lamps sit beyond the rounded body ends; no coplanar panels.
   box(light,side*W*.31,B*.82,L/2-.016,.34,.135,.082);
   box(tail,side*W*.34,B*.77,-L/2+.012,.29,.13,.075);
   box(0xf1b153,side*W*.40,B*.77,-L/2-.022,.075,.075,.025);
 }
 for(const side of [-1,1]){
   box(trim,0,B*.49,side*(L/2+.012),W*.86,.12,.105);
   box(0xe8e4d6,0,B*.68,side*(L/2+.038),.36,.12,.032);
 }
 box(0x39454b,0,B*.73,L/2+.014,W*.39,.13,.035);
 for(let i=0;i<4;i++)box(0xa2aeb0,(i-1.5)*W*.085,B*.73,L/2+.038,.026,.095,.014);
 if(type!=='convertible'){
   p('cabin-'+type,glass,0,0,0,1,1,1);
   const roofL=(rf-rr)*L;
   box(color,0,H-.035,(rf+rr)*L/2,W*.81,.10,roofL+.10);
   // Body-coloured pillars follow the sloped ends of the side windows.
   for(const side of [-1,1]){
     const u=side*(W*.41+.012),bottom=B+.035,top=H-.10;
     for(const [a,b] of [[rb,rr],[fb,rf]]){
       const v0=a*L,v1=b*L,dy=top-bottom,dz=v1-v0;
       box(color,u,(bottom+top)/2,(v0+v1)/2,.07,Math.hypot(dy,dz),.083,{pitch:Math.atan2(dz,dy)});
     }
     if(type!=='coupe'){
       const mid=(rr+rf)*L/2;
       box(trim,u,(bottom+top)/2,mid,.035,top-bottom,.08);
     }
     box(color,u,bottom+.015,(rb+fb)*L/2,.06,.065,(fb-rb)*L);
   }
   if(['suv','station-wagon','van'].includes(type))for(const side of [-1,1]){
     box(trim,side*W*.28,H+.055,(rf+rr)*L/2,.06,.07,roofL*.79);
   }
 }else{
   // Open cabin, two seats and a raked windscreen; no generic roof block.
   box(trim,0,B+.028,-.045*L,W*.72,.045,L*.45);
   for(const side of [-1,1]){
     box(0x5e6665,side*W*.20,B+.10,-.04*L,.43,.16,.47);
     box(0x626b69,side*W*.20,B+.31,-.10*L,.43,.40,.13,{pitch:-.18});
     box(0x535d5d,side*W*.20,B+.49,-.12*L,.24,.16,.14);
     box(trim,side*W*.39,B+.065,-.035*L,.08,.10,L*.38);
   }
   box(glass,0,B+.235,L*.185,W*.73,.35,.052,{pitch:-.48});
   box(color,0,B+.39,L*.16,W*.77,.055,.075);
   for(const side of [-1,1])box(color,side*W*.39,B+.235,L*.185,.065,.38,.07,{pitch:-.48});
 }
 if(type==='pickup'){
   // Open cargo bed sits behind the short cab.
   const bedStart=-L*.46,bedEnd=-L*.14,len=bedEnd-bedStart,mid=(bedStart+bedEnd)/2;
   box(trim,0,B+.035,mid,W*.76,.045,len);
   for(const side of [-1,1])box(color,side*W*.425,B+.18,mid,W*.12,.34,len);
   box(color,0,B+.18,bedStart,W*.86,.34,.11);
   for(let i=0;i<5;i++)box(0x586068,(i-2)*W*.12,B+.066,mid,.027,.018,len-.13);
 }
 if(collision){
   const width=Math.max(W*1.16,W+.22)*scale,length=(L+.16)*scale;
   const top=(type==='convertible'?Math.max(H,B+.59):H+.12)*scale+base;
   collide(x,z,Math.abs(c)*width+Math.abs(n)*length,Math.abs(n)*width+Math.abs(c)*length,top);
 }
}

export function createCivilianCarBatch(THREE,scene,{collide=()=>{},cellSize=32}={}){
 return createStaticObjectBatch(THREE,scene,{
   collide,cellSize,name:'Shared civilian car',createGeometries:createCivilianCarGeometries,
   validate({type='sedan',x,z,yaw=0,base=0,scale=1}){
     if(!civilianCarTypes.includes(type)||![x,z,yaw,base,scale].every(Number.isFinite)||scale<=0)
       throw new RangeError('Invalid civilian car configuration');
   },
   render:renderCivilianCar,
 });
}
