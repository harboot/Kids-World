// Room-specific static props. Coordinates are in the school lot's local
// frame, so no additional scene transforms or animation loops are needed.
const wood=0xbd926b, oak=0xd5b58d, steel=0x647d87, navy=0x354f60,
 teal=0x548e8b, ivory=0xf1ecdb, white=0xe5ebdf, dark=0x35464c,
 blue=0x6698b5, coral=0xd68c72, gold=0xe3b760, green=0x87a66b;
const books=[0x6e9cba,0xc88476,0x91ab70,0xd6b365,0x9686b7,0xe6d8b4];

export function furnishSpecialRooms({part,solid},{L,R,B,F,deck,curb}){
 const box=(c,x,y,z,w,h,d,o)=>part('box',c,x,y,z,w,h,d,o);
 const round=(c,x,y,z,w,h,d,o)=>part('round',c,x,y,z,w,h,d,o);
 const pole=(c,x,y,z,w,h,d,o)=>part('pole',c,x,y,z,w,h,d,o);
 function table(y,x,z,w,d,{height=.79,color=wood}={}){
   box(color,x,y+height-.05,z,w,.10,d);
   for(const a of [-1,1])for(const b of [-1,1])
     box(steel,x+a*(w/2-.13),y+(height-.10)/2,z+b*(d/2-.13),.085,height-.10,.085);
   solid(y,x,z,w,d,height);
 }
 function stool(y,x,z,color=teal){
   pole(steel,x,y+.21,z,.12,.42,.12);
   pole(navy,x,y+.055,z,.38,.09,.38);
   pole(color,x,y+.45,z,.43,.08,.43);
   solid(y,x,z,.43,.43,.49);
 }
 function chair(y,x,z,yaw=0,color=teal){
   const c=Math.cos(yaw),s=Math.sin(yaw);
   const p=(col,u,v,w,h,d,yy)=>box(col,x+c*u+s*v,y+yy,z-s*u+c*v,w,h,d,{yaw});
   p(color,0,0,.49,.085,.49,.45);
   p(color,0,-.21,.49,.43,.07,.72);
   for(const a of [-1,1])for(const b of [-1,1])p(steel,a*.19,b*.19,.055,.41,.055,.205);
   solid(y,x,z,.53,.53,.94);
 }
 function cabinet(y,x,z,w,d,h,color=teal,dir=-1){
   box(color,x,y+h/2,z,w,h,d);
   box(oak,x,y+h+.04,z,w+.04,.08,d+.04);
   const n=Math.max(2,Math.round(w/.65)),span=w/n;
   for(let j=0;j<n;j++){
     const u=x+(j-(n-1)/2)*span;
     box(wood,u,y+h/2,z+dir*(d/2+.024),span-.045,h-.13,.04);
     box(navy,u+span*.27,y+h*.59,z+dir*(d/2+.053),.08,.045,.025);
   }
   solid(y,x,z,w+.04,d+.09,h+.08);
 }
 function rack(y,x,z,w,dir=1){
   // Bookshelf against rear wall, open front facing +Z.
   const d=.48,h=1.72;
   box(navy,x,y+h/2,z-dir*.21,w,h,.065);
   for(const side of [-1,1])box(wood,x+side*(w/2-.045),y+h/2,z,.09,h,d);
   for(let row=0;row<4;row++){
     const level=y+.08+row*.53;
     box(wood,x,level,z,w-.18,.08,d);
     if(row===3)continue;
     const n=Math.floor((w-.26)/.16);
     for(let j=0;j<n;j++){
       const h=.25+.04*((j+row)%4),u=x-w/2+.19+j*.16;
       box(books[(j+2*row)%books.length],u,level+.04+h/2,z+dir*.045,.12,h,.30);
       if(j%3===0)box(ivory,u,level+.12,z+dir*.202,.085,.035,.012);
     }
   }
   solid(y,x,z,w,d,1.72);
 }
 function monitor(y,x,z,top=.79){
   box(navy,x,y+top+.29,z,.54,.33,.075);
   box(blue,x,y+top+.29,z-.048,.46,.25,.021);
   box(steel,x,y+top+.12,z,.09,.14,.09);
   box(steel,x,y+top+.025,z,.27,.05,.20);
   box(dark,x,y+top+.025,z-.32,.40,.035,.15);
 }
 function plant(y,x,z){
   pole(0xb58b6b,x,y+.22,z,.42,.44,.42);
   pole(0x79654c,x,y+.452,z,.34,.035,.34);
   for(let n=0;n<5;n++){
     const a=n*Math.PI*2/5;
     part('crown',n%2?green:0x578c61,x+.16*Math.cos(a),y+.69+.035*(n%3),z+.16*Math.sin(a),.29,.45,.29,{cutoff:55});
   }
   solid(y,x,z,.44,.44,.75);
 }
 function bottle(y,x,z,color,h=.26){
   pole(color,x,y+h/2,z,.135,h,.135);
   pole(ivory,x,y+h+.035,z,.09,.07,.09);
   box(ivory,x,y+h*.47,z+.07,.09,.075,.013);
 }
 function art(y,x,z,w,dir=1){
   box(wood,x,y+2.35,z,w,1.03,.075);
   box(ivory,x,y+2.35,z+dir*.052,w-.14,.89,.025);
   for(let j=0;j<4;j++){
     const h=.16+j*.10;
     box(books[j],x+(j-1.5)*w*.18,y+2.00+h/2,z+dir*.071,w*.135,h,.016);
   }
   box(blue,x,y+2.72,z+dir*.071,w-.28,.12,.016);
 }
 // SCIENCE LAB: keep x=-10.1 clear from doorway to demonstration bench.
 {
   const y=curb;
   cabinet(y,-10.12,B+.48,8.0,.78,.90,navy,1);
   for(let j=0;j<6;j++)bottle(y+.98,-13.55+j*.26,B+.48,[blue,coral,green,gold][j%4],.23+(j%3)*.06);
   // Sink with recessed-looking basin and tap.
   box(white,-6.85,y+1.035,B+.48,.74,.11,.59);
   box(steel,-6.85,y+1.099,B+.48,.52,.026,.39);
   box(dark,-6.85,y+1.116,B+.48,.33,.017,.23);
   box(steel,-6.85,y+1.21,B+.23,.07,.24,.07);
   box(steel,-6.85,y+1.34,B+.34,.07,.06,.23);
   for(const x of [-12.65,-7.55]){
     table(y,x,-9.22,1.40,2.20,{height:.91,color:0xa7c0ba});
     for(const z of [-10.02,-8.45])stool(y,x+(x<-10?-.99:.99),z,blue);
     // Microscope: weighted base, support, stage, tilted eyepiece.
     box(dark,x,y+.955,-9.72,.42,.09,.40);
     box(steel,x-.10,y+1.20,-9.78,.14,.44,.14,{roll:-.28});
     box(navy,x,y+1.16,-9.70,.26,.065,.24);
     box(ivory,x+.04,y+1.42,-9.74,.15,.27,.15,{roll:-.43});
     box(dark,x+.10,y+1.54,-9.74,.13,.08,.13);
     // Test tube rack and colorful specimen bottles.
     box(wood,x,y+.958,-8.79,.83,.10,.32);
     for(let n=0;n<4;n++)bottle(y+1.01,x-.29+n*.19,-8.79,[blue,green,gold,coral][n],.20);
   }
   art(y,-12.9,-6.20,1.8,-1);
   art(y,-7.4,-6.20,1.5,-1);
   // Periodic-table-inspired colored tiles, non-text decorative board.
   box(navy,-10.12,y+2.80,B+.095,3.15,.78,.09);
   for(let row=0;row<3;row++)for(let j=0;j<10;j++)
     if(row>0||j===0||j>6)box(books[(row+j)%6],-11.47+j*.30,y+3.03-row*.23,B+.155,.24,.19,.035);
 }
 // LIBRARY: shelves against back wall, reading table offset from entry.
 {
   const y=curb;
   rack(y,-3.55,B+.37,3.15);
   rack(y,.99,B+.37,3.60);
   table(y,-1.10,-9.50,2.40,1.38);
   for(const x of [-1.73,-.47]){
     chair(y,x,-8.50,Math.PI,blue);
     chair(y,x,-10.50,0,blue);
   }
   for(const x of [-1.73,-.47]){
     box(books[2],x,y+.81,-9.50,.38,.035,.29);
     box(ivory,x,y+.835,-9.50,.33,.018,.25);
     box(navy,x,y+.849,-9.50,.015,.014,.24);
   }
   cabinet(y,-4.72,-7.55,.80,.75,.83,teal);
   box(books[4],-4.72,y+.94,-7.55,.45,.055,.36);
   plant(y,2.63,-7.02);
   art(y,1.72,-6.20,1.35,-1);
 }
 // TEACHERS ROOM: two distinct workstations with clear center aisle.
 {
   const y=curb;
   for(const x of [3.28,7.0]){
     table(y,x,1.70,1.50,.85);
     monitor(y,x,1.88);
     box(ivory,x-.40,y+.81,1.52,.28,.025,.36);
     box(coral,x+.42,y+.83,1.58,.23,.07,.30);
     chair(y,x,.90,0);
   }
   cabinet(y,5.08,F-.48,3.80,.72,1.02,navy);
   // Document trays and binders on the cabinet.
   for(let j=0;j<6;j++){
     const x=3.6+j*.22;
     box(books[j],x,y+1.31,F-.48,.17,.42,.33);
     box(ivory,x,y+1.38,F-.66,.10,.12,.018);
   }
   box(dark,6.27,y+1.25,F-.49,.61,.30,.42);
   box(white,6.27,y+1.42,F-.49,.42,.055,.31);
   // Wall noticeboard, with pinned sheets.
   box(wood,5.12,y+2.38,F-.065,2.50,1.03,.08);
   box(0xc6b190,5.12,y+2.38,F-.124,2.34,.88,.025);
   for(let j=0;j<5;j++){
     const x=4.21+j*.45;
     box(j%2?ivory:0xd9e4d4,x,y+2.36+(j%2)*.17,F-.147,.32,.39,.016,{roll:(j%3-1)*.09});
     round(coral,x,y+2.54+(j%2)*.17,F-.162,.055,.028,.055,{pitch:Math.PI/2});
   }
 }
 // ACTIVITY ROOM upstairs: compact art/craft station and musical corner.
 {
   const y=deck;
   cabinet(y,5.10,F-.43,3.80,.65,.85,teal);
   for(let j=0;j<5;j++)bottle(y+.93,3.60+j*.25,F-.43,books[j],.20);
   for(let j=0;j<4;j++)box(books[j],6.28,y+.95+j*.048,F-.43,.45,.04,.35);
   table(y,5.1,2.25,2.30,1.18,{color:oak});
   for(const x of [4.5,5.7])stool(y,x,1.28,coral);
   for(const x of [4.45,5.7]){
     box(white,x,y+.806,2.25,.42,.025,.30);
     for(let j=0;j<3;j++)box(books[j],x-.12+j*.10,y+.837,2.22,.045,.035,.22,{yaw:.20*j});
   }
   // Upright easel with painting, set to the side of the craft table.
   const ex=2.96,ez=.16;
   for(const a of [-1,1])box(wood,ex+a*.24,y+.84,ez,.075,1.68,.075,{roll:a*-.12});
   box(wood,ex,y+.70,ez-.24,.075,1.50,.075,{pitch:.27});
   box(wood,ex,y+1.11,ez+.04,.76,.12,.16);
   box(ivory,ex,y+1.51,ez+.071,.69,.74,.065);
   box(blue,ex,y+1.39,ez+.113,.58,.32,.020);
   round(gold,ex+.17,y+1.70,ez+.123,.17,.035,.17,{pitch:Math.PI/2});
   solid(y,ex,ez,.78,.65,1.90);
   // Digital keyboard against the other side wall, with its own stool.
   const kx=7.22,kz=.35;
   box(navy,kx,y+.91,kz,.50,.16,1.38);
   for(let j=0;j<12;j++){
     const z=kz-.59+j*.107;
     box(white,kx-.11,y+1.003,z,.27,.035,.099);
     if(j%3!==2)box(dark,kx+.015,y+1.033,z+.05,.16,.027,.046);
   }
   for(const dz of [-.49,.49])box(steel,kx,y+.42,kz+dz,.10,.84,.12);
   solid(y,kx,kz,.52,1.42,1.05);
   stool(y,6.48,kz,blue);
   art(y,5.1,F-.10,1.85,-1);
 }
 // CANTEEN: upgrade existing serving counter with display trays, fridge,
 // kitchen storage, sink, and food/drinks; leave central dining aisle clear.
 {
   const y=curb;
   cabinet(y,-8.90,F-.48,2.25,.76,.86,teal);
   box(white,-8.90,y+1.00,F-.48,.82,.12,.58);
   box(steel,-8.90,y+1.074,F-.48,.54,.028,.38);
   box(steel,-8.90,y+1.18,F-.22,.075,.23,.075);
   box(steel,-8.90,y+1.31,F-.32,.075,.065,.21);
   const fx=-5.75,fz=F-.56;
   box(0x95b3b9,fx,y+1.08,fz,1.08,2.16,.95);
   for(const [yy,h] of [[.64,1.17],[1.72,.90]]){
     box(0xd4e3e0,fx,y+yy,fz-.495,.98,h,.07);
     box(navy,fx+.34,y+yy,fz-.554,.07,.37,.045);
   }
   solid(y,fx,fz,1.12,1.08,2.16);
   for(const x of [-13.75,-12.85,-11.95]){
     bottle(y+1.20,x+.20,3.70,[blue,green,coral][Math.round(x+13.75)],.21);
     round(0xd8ab68,x-.17,y+1.29,4.16,.24,.13,.23);
   }
   for(const x of [-12.65,-5.05]){
     box(0xa6b7b6,x,y+.813,.65,.50,.028,.35);
     round(white,x,y+.843,.65,.29,.028,.29);
     round(gold,x,y+.881,.65,.18,.075,.18);
     bottle(y+.80,x+.45,.65,blue,.18);
   }
   // Lidded waste bin in the unused back corner, away from dining seats.
   const bx=-3.0,bz=F-.55;
   pole(teal,bx,y+.33,bz,.49,.66,.49);
   pole(navy,bx,y+.69,bz,.55,.09,.55);
   box(dark,bx,y+.59,bz-.25,.28,.105,.028);
   solid(y,bx,bz,.55,.55,.74);
   // Menu represented by small food icons, no extra interior signs/text.
   box(navy,-12.80,y+2.55,F-.09,3.50,1.04,.08);
   for(let j=0;j<4;j++){
     const x=-14.03+j*.82;
     round(ivory,x,y+2.55,F-.156,.60,.04,.60,{pitch:Math.PI/2});
     round([gold,coral,green,0xd8b179][j],x,y+2.55,F-.194,.36,.08,.32,{pitch:Math.PI/2});
   }
 }
 // Small entrance hall: wall-mounted display and twin pots tucked against
 // the corridor-facing side walls, not across the central 4 m entry.
 {
   const y=curb;
   for(const x of [-1.76,1.76]){
     plant(y,x,3.5);
     const side=Math.sign(x);
     box(wood,side*2.065,y+2.45,1.60,.08,.93,1.42);
     box(ivory,side*2.01,y+2.45,1.60,.024,.79,1.29);
     for(let n=0;n<3;n++)box(books[n],side*1.99,y+2.42,1.20+n*.40,.016,.35,.27);
   }
 }
}
