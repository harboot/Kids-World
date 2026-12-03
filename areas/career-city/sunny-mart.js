import { curb } from './streets.js';

export const sunnyMartDoorWidth=3.2;
const teal=0x277e78,deep=0x28565d,mint=0x74c7a7,cream=0xffe8b9,
  white=0xf4f0df,gold=0xf7bd4d,wood=0xb78355,steel=0x7b9299,
  dark=0x344850,glass=0x70b9c2;
const productColors=[0xe86e57,0xf4c459,0x79b75f,0x65a8ce,0xf1e5c7,0xc99ad0];

export function addSunnyMart(city,width,depth){
 const {part,collide,sign}=city;
 const left=-width/2,right=width/2,front=depth/2,back=-front,t=.26,top=5.45;
 const box=(c,x,y,z,w,h,d)=>part('box',c,x,y,z,w,h,d);
 const floor=(c,x,z,w,d,y=curb+.012)=>part('plane',c,x,y,z,w,d,1);
 function solid(c,x,z,w,h,d){
   box(c,x,curb+h/2,z,w,h,d);collide(x,z,w,d,curb+h);
 }
 function wall(c,x,z,w,d,b=curb,e=top,blocks=true){
   box(c,x,(b+e)/2,z,w,e-b,d);
   if(blocks)collide(x,z,w,d,e);
 }
 function glaze(x,y,z,w,h,d){
   if(city.glaze)city.glaze(x,y,z,w,h,d);
   else box(glass,x,y,z,w,h,d);
 }
 // Separate walkable floor, side/rear walls and roof. No solid block in the doorway.
 box(0xd8d0ba,0,curb/2,0,width,curb,depth);
 collide(0,0,width,depth,curb);
 const apronDepth=5.0;
 floor(0xe3cfab,0,front+apronDepth/2,width-.10,apronDepth,.075);
 floor(0xf3deac,0,front+apronDepth/2,3.6,apronDepth,.093);
 for(const x of [-2.15,2.15]){
   floor(teal,x,front+2.5,.09,4.5,.102);
 }
 for(const side of [-1,1]){
   const x=side*(width/2-t/2);
   wall(white,x,-t/2,t,depth-t);
   box(teal,x+side*.012,1.0,0,t+.04,1.68,depth-.52);
   box(mint,x+side*.028,3.65,0,t+.068,.20,depth-.52);
 }
 wall(white,0,back+t/2,width-2*t,t);
 box(teal,0,1.0,back+t/2-.025,width-2*t,1.68,t+.05);
 // Raised flat roof, distinct parapet and rounded-color canopy band.
 box(white,0,top+.14,0,width+.34,.28,depth+.34);
 box(teal,0,top+.38,front+.10,width+.55,.36,.26);
 box(teal,0,top+.38,back-.10,width+.55,.36,.26);
 for(const side of [-1,1])box(teal,side*(width/2+.12),top+.38,0,.26,.36,depth-.12);
 box(0xc5c9b9,0,top+.295,0,width-.45,.028,depth-.48);

 // Full-height front glazing and permanent open double entrance.
 const door=sunnyMartDoorWidth,windowTop=3.48,windowBottom=.48;
 for(const side of [-1,1]){
   const a=door/2+.16,b=width/2-t,span=b-a,cx=side*(a+b)/2;
   wall(teal,cx,front-t/2,span,t,curb,windowBottom,false);
   wall(white,cx,front-t/2,span,t,windowTop,top,false);
   glaze(cx,(windowTop+windowBottom)/2,front-.12,span-.03,windowTop-windowBottom,.07);
   collide(cx,front-.12,span,.26,top);
   for(let i=0;i<=3;i++){
     const x=side*(a+span*i/3);
     box(deep,x,(windowTop+windowBottom)/2,front-.055,.10,windowTop-windowBottom,.13);
   }
   for(const y of [windowBottom,1.65,windowTop])box(deep,cx,y,front-.045,span,.075,.13);
   wall(deep,side*(door/2+.08),front-.10,.16,.30,curb,top);
   // Parked-open glazed door leaves, aligned outside the opening.
   box(steel,side*(door/2+.23),1.62,front+.40,.08,2.95,.72);
   glaze(side*(door/2+.23),1.62,front+.40,.035,2.57,.55);
   box(deep,side*(door/2+.23),1.62,front+.79,.12,2.95,.08);
   collide(side*(door/2+.23),front+.40,.12,.80,3.10);
 }
 wall(white,0,front-t/2,door,t,3.14,top,false);
 box(deep,0,3.17,front+.03,door+.32,.16,.29);
 box(teal,0,4.48,front+.12,width-.30,1.42,.24);
 box(gold,0,3.86,front+.26,width-.44,.18,.12);
 sign('SUNNYMART',teal,0,4.54,front+.255,8.8,1.02,768,120);
 // Sun emblem on the main fascia, no external textures.
 for(const side of [-1,1]){
   const x=side*5.35;
   part('round',gold,x,4.55,front+.30,.64,.10,.64,{pitch:Math.PI/2});
   for(let i=0;i<8;i++){
     const a=i*Math.PI/4;
     part('box',gold,x+Math.cos(a)*.47,4.55+Math.sin(a)*.47,front+.355,.22,.085,.06,{roll:a});
   }
 }
 // Broad striped canopy; no posts across the pedestrian entrance.
 box(deep,0,3.49,front+.62,width+.18,.20,1.52);
 for(let i=0;i<12;i++){
   const w=(width+.18)/12;
   box(i%3===0?gold:i%3===1?teal:mint,(i-5.5)*w,3.615,front+.64,w-.012,.065,1.56);
 }
 box(cream,0,3.46,front+1.40,width+.19,.11,.09);
 // Floor finish and contrasting central aisle; tile gaps avoid z-fighting.
 floor(0xf3e8cf,0,0,width-2*t,depth-2*t);
 for(let z=-5.5;z<=5.5;z+=1.25)for(let x=-6.75;x<=6.75;x+=1.5)
   floor((Math.round((z+5.5)/1.25)+Math.round((x+6.75)/1.5))%2?0xeadfca:0xf7efdc,x,z,1.47,1.22,curb+.019);
 floor(0xdce8cd,0,-.2,2.55,12.85,curb+.026);
 floor(deep,0,front-.65,2.7,.85,curb+.031);
 // Open shelving with a simple low-poly product assortment.
 function shelf(x,z,w,d,variant){
   const h=1.72;
   solid(wood,x,z,w,h,d*.34);
   for(const dx of [-w/2+.07,w/2-.07])box(deep,x+dx,curb+h/2,z,.14,h,d);
   for(let row=0;row<3;row++){
     const y=curb+.26+row*.54;
     box(white,x,y,z,w,.075,d);
     box(teal,x,y+.035,z+d/2+.015,w,.08,.055);
     for(let i=0;i<Math.floor(w/.32);i++)for(const side of [-1,1]){
       const px=x-w/2+.21+i*.32,pz=z+side*d*.31;
       const c=productColors[(i+row+variant+(side>0?2:0))%productColors.length];
       const hh=.18+.055*((i+variant+row)%3);
       if((i+row)%3===0)part('pole',c,px,y+.045+hh/2,pz,.14,hh,.14);
       else box(c,px,y+.045+hh/2,pz,.20,hh,.19);
     }
   }
   collide(x,z,w,d,curb+h);
 }
 for(const x of [-3.55,3.55])for(const z of [-2.8,.5])shelf(x,z,3.25,1.02,Math.round(x+z+9));
 // Refrigerators line the east wall with colored bottles visible through glass.
 for(const [k,z] of [-4.7,-2.8,-.9].entries()){
   const x=right-1.0;
   solid(white,x,z,1.05,2.36,1.65);
   box(0x477b88,x-.54,1.41,z,.05,1.83,1.45);
   for(let row=0;row<3;row++)for(let i=0;i<4;i++){
     const pz=z-.54+i*.36,y=.53+row*.51;
     part('pole',productColors[(i+row+k)%6],x-.59,y,pz,.13,.28,.13);
     box(white,x-.63,y-.18,pz,.11,.055,.34);
   }
   glaze(x-.70,1.41,z,.035,1.87,1.46);
   box(steel,x-.73,1.25,z+.57,.06,.32,.06);
 }
 // Fruit and vegetable crates at the back left; clear central cross-aisle.
 for(const [k,x] of [-6.4,-3.8,3.8,6.3].entries()){
   const z=back+1.05;
   solid(wood,x,z,1.9,.78,1.12);
   box(0x83613f,x,curb+.80,z,1.72,.06,.96);
   for(let i=0;i<7;i++){
     const px=x+(i%4-1.5)*.39,pz=z+(Math.floor(i/4)-.5)*.40;
     part('crown',[0xe66243,0x8cb949,0xf0be53,0xe69c46][k],px,curb+.96,pz,.32,.30,.32);
   }
 }
 sign('FRESH PRODUCE',teal,0,3.56,back+t+.025,4.2,.51,512,80);
 // Checkout, payment display and small bagging counter near the front.
 for(const [k,x] of [-5.9,5.9].entries()){
   const z=4.1;
   solid(teal,x,z,2.1,.90,1.08);
   box(white,x,curb+.95,z,2.22,.10,1.19);
   box(dark,x-.42,1.20,z-.12,.58,.26,.37);
   box(dark,x+.41,1.40,z-.15,.43,.32,.09);
   box(glass,x+.41,1.40,z-.205,.35,.25,.025);
   box(steel,x+.41,1.18,z-.15,.15,.13,.16);
   box(gold,x,1.08,z+.29,.32,.075,.26);
   sign('CHECKOUT '+(k+1),deep,x,2.65,z,1.9,.35,256,64);
   box(deep,x,2.98,z,.065,.55,.065);
 }
 // Ceiling fixtures are static emissive-looking trim, avoiding new lights/draw calls.
 for(const z of [-4.8,0,4.8])for(const x of [-5,0,5]){
   box(steel,x,top-.08,z,2.5,.12,.47);
   box(0xfff4c8,x,top-.16,z,2.32,.055,.34);
 }
 // Trolley parking outside the glazing, not in the center entry or parking aisle.
 for(const x of [-6.35,-5.65,5.65]){
   const z=front+2.0;
   box(steel,x,.72,z,.53,.38,.72);
   box(deep,x,.98,z-.35,.58,.07,.09);
   box(steel,x,.35,z,.06,.52,.06);
   for(const u of [-.20,.20])for(const v of [-.25,.25])
     part('pole',dark,x+u,.15,z+v,.19,.09,.19,{pitch:Math.PI/2,yaw:Math.PI/2});
   collide(x,z,.57,.78,1.02);
 }
 // Four front-facing and two back-facing rooftop advertisements.
 const ads=[
   [-6.1,2.9,3.5,'FRESH FRUIT',0xdd7149,0xf6c753,0],
   [-2.1,3.1,3.6,'DAILY DEALS',0x527aa6,0xb5d7ec,0],
   [2.1,3.1,3.6,'BAKERY',0xa65e6e,0xf4c8ac,0],
   [6.1,2.9,3.5,'ICE CREAM',0x567eaa,0xf6c4d5,0],
   [-3.9,-3.65,5.2,'SHOP HAPPY',teal,gold,Math.PI],
   [3.9,-3.65,5.2,'FRESH EVERY DAY',0x895e99,0xe0c1ec,Math.PI],
 ];
 for(const [x,z,w,label,c,accent,yaw] of ads){
   const dir=Math.cos(yaw),y=top+1.75,h=1.48;
   for(const dx of [-w*.33,w*.33]){
     box(steel,x+dx,top+.77,z,.15,1.0,.18);
     box(dark,x+dx,top+.32,z,.52,.12,.58);
   }
   box(dark,x,y,z,w+.16,h+.15,.23);
   box(c,x,y,z+dir*.135,w,h,.07);
   box(accent,x,y-h/2+.12,z+dir*.19,w-.12,.14,.035);
   sign(label,c,x,y+.16,z+dir*.192,w-.25,.65,512,96,yaw);
   for(const side of [-1,1])box(accent,x+side*(w/2-.14),y,z+dir*.192,.085,h-.18,.035);
 }
}
