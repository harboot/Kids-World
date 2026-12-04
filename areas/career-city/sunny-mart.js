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
 // Split wall colors into actual adjacent wall sections, not duplicate skins.
 for(const side of [-1,1]){
   const x=side*(width/2-t/2);
   wall(teal,x,t/2,t,depth-t,curb,1.84,false);
   wall(white,x,t/2,t,depth-t,1.84,top,false);
   collide(x,t/2,t,depth-t,top);
   box(mint,x+side*(t/2+.024),3.65,0,.038,.20,depth-.58);
 }
 wall(teal,0,back+t/2,width,t,curb,1.84,false);
 wall(white,0,back+t/2,width,t,1.84,top,false);
 collide(0,back+t/2,width,t,top);
 // Raised flat roof, distinct parapet and rounded-color canopy band.
 box(white,0,top+.14,0,width+.34,.28,depth+.34);
 box(teal,0,top+.38,front+.10,width+.55,.36,.26);
 box(teal,0,top+.38,back-.10,width+.55,.36,.26);
 // West parapet is split at the stair landing; east remains continuous.
 box(teal,width/2+.12,top+.38,0,.26,.36,depth-.12);
 for(const [a,b] of [[-depth/2,-5.88],[-3.72,depth/2]])
   box(teal,-width/2-.12,top+.38,(a+b)/2,.26,.36,b-a);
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
   for(const y of [.19,3.05])box(steel,side*(door/2+.23),y,front+.40,.08,.12,.72);
   box(steel,side*(door/2+.23),1.62,front+.065,.08,2.76,.08);
   glaze(side*(door/2+.23),1.62,front+.40,.035,2.57,.55);
   box(deep,side*(door/2+.23),1.62,front+.79,.12,2.95,.08);
   collide(side*(door/2+.23),front+.40,.12,.80,3.10);
 }
 wall(white,0,front-t/2,door,t,3.14,top,false);
 box(deep,0,3.17,front+.03,door+.32,.16,.29);
 box(teal,0,4.48,front+.12,width-.30,1.42,.24);
 box(gold,0,3.86,front+.26,width-.44,.18,.12);
 sign('SUNSET MART',teal,0,4.54,front+.275,8.8,1.02,768,120);
 // Two mountain silhouettes overlap the lower half of a warm setting sun.
 for(const side of [-1,1]){
   const x=side*5.55;
   part('round',0xffad43,x,4.62,front+.31,.80,.075,.80,{pitch:Math.PI/2});
   part('roof',0x355a66,x-.25,4.35,front+.39,.91,.59,.18);
   part('roof',0x527c75,x+.32,4.31,front+.49,.85,.53,.17);
   box(cream,x,4.04,front+.37,1.35,.045,.06);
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
   floor((Math.round((z+5.5)/1.25)+Math.round((x+6.75)/1.5))%2?0xeadfca:0xf7efdc,x,z,1.47,1.22,curb+.035);
 floor(0xdce8cd,0,-.2,2.55,12.85,curb+.06);
 floor(deep,0,front-.65,2.7,.85,curb+.085);
 // Product geometry is shared by island shelves, wall racks and chillers.
 function product(x,y,z,k,face=1){
   const c=productColors[k%productColors.length],kind=k%6;
   if(kind===0||kind===3){
     const h=kind===0?.27:.34;
     part('pole',c,x,y+h/2,z,.145,h,.145);
     part('pole',cream,x,y+h+.032,z,.085,.06,.085);
     part('pole',white,x,y+h*.48,z,.151,.095,.151);
   }else if(kind===2){
     part('pole',c,x,y+.12,z,.19,.24,.19);
     part('pole',steel,x,y+.246,z,.198,.024,.198);
     part('pole',cream,x,y+.12,z,.198,.085,.198);
   }else{
     const w=kind===4?.17:.23,h=kind===4?.32:.25;
     box(c,x,y+h/2,z,w,h,.18);
     box(cream,x,y+h*.58,z+face*.096,w*.73,.09,.012);
     box(kind===5?gold:white,x,y+h*.84,z+face*.104,w*.45,.025,.012);
   }
 }
 function shelf(x,z,w,d,variant,wallSide=0){
   const h=wallSide?2.55:1.85,th=.14,inner=w-2*th-.032;
   // End panels, back and shelves occupy separate volumes. Boards stop short
   // of the uprights and backing; trim sits clear of the white shelf edge.
   for(const side of [-1,1])box(deep,x+side*(w/2-th/2),curb+h/2,z,th,h,d);
   const backZ=wallSide?z-wallSide*(d/2-.055):z;
   box(wood,x,curb+h/2,backZ,inner,h-.045,.10);
   const rows=wallSide?4:3;
   for(let row=0;row<rows;row++){
     const y=curb+.22+row*.55;
     for(const face of wallSide?[wallSide]:[-1,1]){
       const sd=wallSide?d-.15:d/2-.08;
       const pz=wallSide?z+face*.045:z+face*(.06+sd/2);
       box(white,x,y,pz,inner,.075,sd);
       const edge=pz+face*(sd/2+.019);
       box(teal,x,y+.006,edge,inner-.025,.058,.032);
       for(let i=0;i<Math.floor(inner/.31);i++){
         const px=x-inner/2+.18+i*.31;
         product(px,y+.044,pz,variant+i+row*2+(face>0?1:0),face);
       }
     }
   }
   box(deep,x,curb+h+.055,z,w-.015,.09,d-.025);
   collide(x,z,w,d,curb+h+.10);
 }
 // Six shorter gondolas make three distinct shopping rows and wide side aisles.
 for(const x of [-3.85,3.85])for(const [i,z] of [-2.45,.0,2.35].entries()){
   shelf(x,z,2.8,.92,Math.round(x+z+12));
   sign(['PANTRY','SNACKS','HOUSEHOLD'][i],deep,x,2.12,z+.49,1.9,.20,256,48);
   for(const dx of [-.86,.86])box(steel,x+dx,1.99,z,.055,.14,.055);
 }
 // Back wall: tall racks on either side of the produce sign/central aisle.
 for(const [i,x] of [-5.65,5.65].entries())shelf(x,back+.67,4.8,.75,i+3,1);
 // West-wall racks rotate the common shelf geometry into the aisle.
 function rotatedShelf(x,z,w,d,variant){
   // Local shelf +Z points toward +X; preserve exact rotated collision bounds.
   const facade={
     part(shape,c,u,y,v,a,b,e,options={}){part(shape,c,x+v,y,z-u,a,b,e,{...options,yaw:(options.yaw??0)+Math.PI/2});},
     collide(u,v,a,b,h){collide(x+v,z-u,b,a,h);}
   };
   // A small dedicated wall-rack frame uses the same product palette.
   const H=2.6,inner=w-.28;
   for(const s of [-1,1])facade.part('box',deep,s*(w/2-.065),curb+H/2,0,.13,H,d);
   facade.part('box',wood,0,curb+H/2,-d/2+.055,inner,H-.04,.10);
   for(let row=0;row<4;row++){
     const y=curb+.24+row*.55;
     facade.part('box',white,0,y,.045,inner,.075,d-.15);
     facade.part('box',teal,0,y+.006,d/2-.01,inner-.025,.058,.032);
     for(let i=0;i<Math.floor(inner/.30);i++){
       const u=-inner/2+.18+i*.30,c=productColors[(variant+i+row)%6];
       if((i+row)%3===0){
         facade.part('pole',c,u,y+.18,.04,.15,.27,.15);
         facade.part('pole',cream,u,y+.335,.04,.09,.04,.09);
       }else{
         facade.part('box',c,u,y+.19,.04,.22,.28,.18);
         facade.part('box',cream,u,y+.20,.14,.15,.10,.015);
       }
     }
   }
   facade.part('box',deep,0,curb+H+.055,0,w-.015,.09,d-.025);
   facade.collide(0,0,w,d,curb+H+.10);
 }
 for(const [i,z] of [-4.1,-.9,2.0].entries())rotatedShelf(left+.65,z,2.85,.78,i+1);
 // Four glass-fronted refrigerated cases: hollow frame, shelves, labels and bottles.
 for(const [k,z] of [-4.65,-2.78,-.91,.96].entries()){
   const x=right-.78,w=1.12,d=1.73,h=2.58;
   box(white,x,curb+.13,z,w,.26,d);
   box(white,x,curb+h-.13,z,w,.26,d);
   box(0x477b88,x+w/2-.065,curb+h/2,z,.13,h-.54,d-.28);
   for(const side of [-1,1])box(white,x,curb+h/2,z+side*(d/2-.065),w,h-.54,.13);
   for(let row=0;row<4;row++){
     const y=curb+.36+row*.49;
     box(white,x-.025,y,z,w-.16,.065,d-.29);
     for(let i=0;i<5;i++){
       const pz=z-.59+i*.29,c=productColors[(i+row+k)%6];
       part('pole',c,x-.14,y+.18,pz,.16,.27,.16);
       part('pole',cream,x-.14,y+.34,pz,.09,.045,.09);
       part('pole',white,x-.14,y+.18,pz,.168,.08,.168);
     }
   }
   glaze(x-w/2-.025,curb+h/2,z,.035,h-.53,d-.22);
   for(const side of [-1,1])box(steel,x-w/2-.055,curb+h/2,z+side*(d/2-.105),.07,h-.46,.08);
   box(steel,x-w/2-.09,1.38,z+.55,.07,.32,.07);
   sign(k%2?'DAIRY':'COLD DRINKS',teal,x-w/2-.075,curb+h-.13,z,d-.17,.17,256,48,-Math.PI/2);
   collide(x,z,w+.18,d,curb+h);
 }
 // Compact produce islands between the shopping rows, with a clear center aisle.
 for(const [k,[x,z]] of [[-1.36,-1.22],[1.36,-1.22],[-1.36,1.18],[1.36,1.18]].entries()){
   solid(wood,x,z,1.12,.72,1.05);
   box(0x83613f,x,curb+.745,z,.96,.035,.89);
   for(const s of [-1,1]){
     box(wood,x+s*.505,curb+.84,z,.11,.18,1.05);
     box(wood,x,curb+.84,z+s*.47,.90,.18,.11);
   }
   for(let i=0;i<7;i++){
     const px=x+(i%4-1.5)*.235,pz=z+(Math.floor(i/4)-.5)*.37;
     part('crown',[0xe66243,0x8cb949,0xf0be53,0xe69c46][k],px,curb+.96,pz,.22,.24,.24);
   }
 }
 sign('FRESH PRODUCE',teal,0,3.56,back+t+.045,4.2,.51,512,80);
 sign('SNACKS & GROCERIES',deep,left+t+.065,3.25,-1.6,5.4,.43,512,80,Math.PI/2);
 sign('CHILLED FOOD',deep,right-t-.065,3.25,-1.8,5.4,.43,512,80,-Math.PI/2);
 // Small promotion island in the right-front corner, separate from checkout.
 for(const [i,x] of [-2.65,2.65].entries()){
   const z=4.9;
   solid(wood,x,z,1.30,.55,.67);
   box(cream,x,curb+.58,z,1.34,.045,.72);
   for(let j=0;j<4;j++)product(x-.44+j*.29,curb+.607,z,i+j+1);
   sign('SPECIAL OFFER',teal,x,curb+.30,z+.355,1.15,.19,256,48);
 }
 // Checkout, payment display and small bagging counter near the front.
 for(const [k,x] of [-5.9,5.9].entries()){
   const z=4.65;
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
 // New bakery nook, freezer island, basket stack and a small floral display.
 const bx=-6.35,bz=-5.05;
 // The bakery remains in the front left, independent of the produce islands.
 const bakeryX=-7.63,bakeryZ=3.62;
 solid(wood,bakeryX,bakeryZ,.65,.82,1.25);
 box(cream,bakeryX,curb+.84,bakeryZ,.69,.055,1.30);
 for(let i=0;i<5;i++)part('crown',i%2?0xc88e4a:0xe6b16a,bakeryX,curb+.99,bakeryZ-.44+i*.22,.32,.23,.17,{yaw:i*.45});
 sign('BAKERY',deep,bakeryX+.365,1.49,bakeryZ,1.12,.23,256,64,Math.PI/2);
 // Low chest freezer near east-front wall, with recessed top glass and divided lids.
 const fx=7.67,fz=2.65;
 solid(white,fx,fz,.83,.79,1.55);
 box(0x658e97,fx,curb+.815,fz,.75,.05,1.43);
 for(const v of [-.36,.36]){
   box(0xa9d5d7,fx,curb+.851,fz+v,.64,.035,.65);
   box(steel,fx-.29,curb+.89,fz+v,.06,.035,.21);
 }
 sign('FROZEN',teal,fx-.44,.56,fz,1.28,.25,256,64,-Math.PI/2);
 // Nested shopping baskets by the entrance.
 for(let i=0;i<5;i++){
   const y=.20+i*.085;
   box(teal,3.62,y,6.05,.47,.06,.33);
   for(const s of [-1,1]){
     box(deep,3.62+s*.22,y+.085,6.05,.035,.16,.34);
     box(deep,3.62,y+.085,6.05+s*.15,.41,.16,.035);
   }
 }
 collide(3.62,6.05,.50,.37,.82);
 // Ceiling fixtures are static emissive-looking trim, avoiding new lights/draw calls.
 for(const z of [-4.8,0,4.8])for(const x of [-5,0,5]){
   box(steel,x,top-.08,z,2.5,.12,.47);
   box(0xfff4c8,x,top-.16,z,2.32,.055,.34);
 }
 // Wire baskets with open interiors, handles, frames and four wheels.
 function trolley(x,z){
   const w=.58,d=.82;
   box(steel,x,.43,z,w,.055,d);
   for(const side of [-1,1]){
     const xx=x+side*(w/2-.025);
     for(const y of [.49,.70,.91])box(steel,xx,y,z,.036,.035,d);
     for(let i=0;i<7;i++)box(steel,xx,.70,z-d/2+.07+i*.112,.028,.43,.028);
     for(const v of [-.30,.30]){
       box(steel,xx,.28,z+v,.065,.30,.065);
       part('pole',dark,xx,.12,z+v,.21,.075,.21,{pitch:Math.PI/2,yaw:Math.PI/2});
       part('pole',cream,xx+side*.045,.12,z+v,.10,.025,.10,{pitch:Math.PI/2,yaw:Math.PI/2});
     }
     part('box',steel,xx,.91,z+.47,.045,.34,.045,{pitch:.40});
   }
   for(const side of [-1,1]){
     const zz=z+side*d/2;
     for(const y of [.49,.70,.91])box(steel,x,y,zz,w-.085,.035,.036);
     for(let i=0;i<5;i++)box(steel,x-.20+i*.10,.70,zz,.028,.43,.028);
   }
   box(teal,x,1.07,z+.54,w+.07,.075,.075);
   box(steel,x,.28,z,w-.08,.045,.62);
   collide(x,z,w+.10,d+.26,1.10);
 }
 for(const x of [-6.8,-5.95,-5.1,5.65])trolley(x,front+2.05);
 trolley(-6.6,front-1.02);
 // Front edge billboard bank: four columns, each with three stacked panels.
 // Supports sit inside the roof perimeter; their back faces leave the terrace clear.
 const ads=[
  ['FRESH FRUIT','ORGANIC FOOD','JUICE BAR'],
  ['DAILY DEALS','FAMILY SAVINGS','SHOP HAPPY'],
  ['BAKERY','FRESH BREAD','COFFEE TIME'],
  ['ICE CREAM','COLD DRINKS','SWEET TREATS']
 ];
 const colors=[0xdd7149,0x527aa6,0xa65e6e,0x567eaa,0x277e78,0x9b774d];
 const z=front-.72,w=3.58,h=1.13;
 for(const [i,labels] of ads.entries()){
   const x=(i-1.5)*4.0;
   for(const dx of [-w*.34,w*.34]){
     box(steel,x+dx,top+2.62,z,.18,4.20,.22);
     box(dark,x+dx,top+.36,z,.48,.10,.53);
   }
   for(const [j,label] of labels.entries()){
     const y=top+1.08+j*1.34,c=colors[(i+j*2)%colors.length];
     box(dark,x,y,z,w+.13,h+.10,.23);
     box(c,x,y,z+.142,w,h,.055);
     box(gold,x,y-h/2+.10,z+.18,w-.12,.075,.028);
     sign(label,c,x,y+.08,z+.184,w-.24,.61,512,96);
   }
 }
}
