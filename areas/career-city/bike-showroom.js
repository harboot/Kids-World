import { curb } from './streets.js';
import { addBicycle } from './shop-displays.js';
import { SURFACE_GAP } from '../../core/geometry.js';

export const bikeShowroomDoor=3.5;
export function addBikeShowroom(city,width,depth){
 const {part,collide,sign,glaze}=city;
 const w=width/2,d=depth/2,wall=.24,h=5.10,roof=curb+h;
 const dark=0x354d54,teal=0x307e79,cream=0xf4efe3,steel=0x9fb8b7;
 const box=(c,x,y,z,a,b,e,opts)=>part('box',c,x,y,z,a,b,e,opts);
 const wallAt=(x,z,a,e)=>{box(cream,x,curb+h/2,z,a,h,e);collide(x,z,a,e,roof);};
 // One broad, unobstructed single-storey showroom for future furnishings.
 box(0xc9d3ce,0,curb/2,0,width,curb,depth);collide(0,0,width,depth,curb);
 part('plane',0xe0e6dd,0,curb+SURFACE_GAP.detail,0,width-.5,depth-.5,1);
 for(const x of [-w+wall/2,w-wall/2])wallAt(x,0,wall,depth);
 wallAt(0,-d+wall/2,width-wall*2,wall);
 box(dark,0,roof+.12,0,width+.30,.24,depth+.30);
 box(teal,0,roof+.31,0,width+.36,.14,depth+.36);
 // Central entrance stays genuinely open. Side windows use real transparent glazing.
 const door=bikeShowroomDoor,front=d-wall/2,low=curb+.44,high=curb+3.60;
 for(const side of [-1,1]){
   const a=door/2,b=w-wall;
   const x=side*(a+b)/2,span=b-a;
   box(dark,x,(curb+low)/2,front,span,low-curb,wall);
   box(cream,x,(roof+high)/2,front,span,roof-high,wall);
   if(glaze)glaze(x,(low+high)/2,front,span-.10,high-low-.10,.065);
   else box(0x80a9b0,x,(low+high)/2,front,span-.10,high-low-.10,.065);
   collide(x,front,span,wall,roof);
   for(let j=0;j<=3;j++)box(dark,side*(a+j*span/3),(low+high)/2,d+.018,.085,high-low,.12);
   for(const y of [low,high])box(dark,x,y,d+.02,span,.09,.12);
 }
 box(teal,0,(roof+high)/2,front,door,roof-high,wall);
 for(const side of [-1,1])box(steel,side*(door/2-.025),(curb+high)/2,d+.035,.075,high-curb,.14);
 // Projecting sign and short canopy stay within the shop's east setback.
 box(dark,0,curb+4.25,d+.13,width-.42,.94,.22);
 sign('BIKE SHOP',dark,0,curb+4.25,d+.259,10.7,.70,768,96);
 box(teal,0,curb+3.77,d+.54,width-.34,.15,1.12);
 box(steel,0,curb+3.87,d+.54,width-.22,.055,1.17);
 for(const x of [-5.4,0,5.4])box(0xffedc0,x,curb+3.66,d+.59,1.35,.045,.23);
 part('plane',0xd5c9ac,0,curb+.018,d+.88,width-.25,1.76,1);
 // Oversized bicycle landmark retained above the storefront on a proper support.
 const z=d-2.2,base=roof+.67;
 for(const x of [-2.64,2.64]){
   box(steel,x,roof+.28,z,1.20,.44,1.18);
   box(dark,x,roof+.58,z,.83,.17,.68);
 }
 addBicycle(part,0,base,z,1.36,0x3eaaa0);
 for(const x of [-5.4,0,5.4])for(const z of [-4,0,4]){
   box(steel,x,roof-.10,z,2.25,.12,.38);
   box(0xfff3d5,x,roof-.183,z,2.13,.04,.32);
 }
}
