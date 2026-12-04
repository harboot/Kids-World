import { slateElevator } from './office-lobby.js';

// The datacenter occupies the existing podium floor, not an added storey.
export function addHarbootDatacenter(city,{width,depth},bottom,top){
 const {part,sign}=city, floor=bottom+.12, ceiling=top-.14, h=ceiling-floor,t=.24;
 const navy=0x182b40,metal=0x42556c,steel=0x7891a4,cyan=0x53f5ff,blue=0x2586b7,purple=0xcf70f5;
 const blockers=[],powered=[],hologram=[],rackPower=[];
 const box=(c,x,y,z,w,h,d,o)=>part('box',c,x,y,z,w,h,d,o);
 const lit=(c,x,y,z,w,h,d,o)=>box(c,x,y,z,w,h,d,{...o,unlit:true});
 const poweredPart=(shape,...args)=>powered.push([shape,...args]);
 const power=(...args)=>poweredPart('box',...args);
 const holo=(shape,...args)=>hologram.push([shape,...args]);
 const solid=(c,x,z,w,d,h)=>{box(c,x,floor+h/2,z,w,h,d);blockers.push({x,z,w,d});};
 box(navy,0,bottom+.06,0,width,.12,depth);
 box(navy,0,top-.07,0,width,.14,depth);
 for(const s of [-1,1]){
   box(metal,s*(width/2-t/2),(floor+ceiling)/2,0,t,h,depth);
   box(metal,0,(floor+ceiling)/2,s*(depth/2-t/2),width-2*t,h,t);
   power(cyan,s*(width/2-t-.06),ceiling-.13,0,.065,.055,depth-.65);
 }
 // Raised-floor style tiles and aisle guides, no physical steps.
 for(let z=-11;z<12;z+=2)for(const x of [-2.52,0,2.52]){
   part('plane',x===0?0x687a89:0x34465a,x,floor+.014,z,2.48,1.96,1);
 }
 for(const x of [-1.43,1.43])power(blue,x,floor+.031,0,.045,.022,21.6);
 // Server rack fronts face the cold aisle. Rows of removable-looking
 // modules, vents, status LEDs and small status screens, fully opaque backs.
 function rack(x,z,yaw=0){
   const start=powered.length;
   const w=1.12,d=.83,height=2.43,cs=Math.cos(yaw),sn=Math.sin(yaw);
   const draw=(c,u,y,v,a,b,k,unlit=false)=>(unlit?power:box)(c,x+cs*u+sn*v,y,z-sn*u+cs*v,a,b,k,{yaw});
   draw(navy,0,floor+height/2,0,w,height,d);
   blockers.push({x,z,w:Math.abs(cs)*w+Math.abs(sn)*d,d:Math.abs(sn)*w+Math.abs(cs)*d});
   draw(metal,0,floor+height/2,d/2+.016,w-.10,height-.12,.032);
   for(let row=0;row<9;row++){
     const y=floor+.23+row*.245;
     draw(0x223447,0,y,d/2+.047,w-.22,.205,.035);
     draw(steel,-.10,y,d/2+.071,.51,.043,.015);
     draw(row%4===0?purple:cyan,.33,y+.032,d/2+.077,.060,.046,.022,true);
     draw(row%3===0?0x99e2ac:blue,.23,y+.032,d/2+.077,.044,.035,.022,true);
   }
   for(const u of [-.49,.49])draw(steel,u,floor+height/2,d/2+.056,.045,height-.10,.048);
   draw(cyan,0,floor+height-.06,d/2+.054,.77,.035,.022,true);
   rackPower.push({x,z,start,end:powered.length});
 }
 for(const s of [-1,1])for(let z=-10.6;z<10;z+=1.36)rack(s*3.03,z,-s*Math.PI/2);
 for(const x of [-2.42,-1.21,0,1.21,2.42])rack(x,10.97,Math.PI);
 // Back wall filled with power/control cabinets outside the lift enclosure.
 for(const x of [-2.52,-1.26,0,1.26,2.52])rack(x,-10.97,0);
 // Existing lift shaft anchor and forward-facing door. No ground colliders.
 const e=slateElevator,ez=e.entranceZ;
 solid(navy,e.x,e.z,e.width,e.depth,2.75);
 for(const s of [-1,1]){
   box(steel,s*.54,floor+1.27,ez+.052,1.04,2.42,.075);
   lit(cyan,s*1.20,floor+1.36,ez+.12,.075,2.65,.045);
 }
 box(navy,0,floor+2.76,ez+.10,2.68,.23,.17);
 lit(cyan,0,floor+2.77,ez+.20,2.42,.085,.035);
 sign('DATACENTER',navy,0,floor+2.93,ez+.22,2.45,.24,512,64);
 box(metal,1.52,floor+1.22,ez+.08,.22,.43,.11);
 lit(cyan,1.52,floor+1.26,ez+.147,.105,.09,.025);
 // Central holographic command table with transparent-looking faceted
 // wireframe globe and a raised digital map. Static, no new frame work.
 const z=3.8;
 solid(navy,0,z,1.54,2.24,.92);
 box(steel,0,floor+.95,z,1.65,.13,2.37);
 box(0x102e4a,0,floor+1.04,z,1.46,.065,2.15);
 for(const s of [-1,1]){
   power(cyan,s*.72,floor+1.092,z,.05,.038,2.05);
   power(cyan,0,floor+1.092,z+s*1.04,1.47,.038,.05);
 }
 for(let j=0;j<5;j++){
   power(blue,-.46+j*.23,floor+1.10,z-.43,.018,.018,.80);
   power(blue,0,floor+1.10,z-.81+j*.19,.96,.018,.016);
 }
 const gy=floor+1.74;
 for(const yaw of [0,Math.PI/3,Math.PI*2/3])
   holo('tire',cyan,0,gy,z,.97,.97,.18,{yaw});
 holo('tire',blue,0,gy,z,1.06,1.06,.18,{pitch:Math.PI/2});
 holo('round',0x257aa4,0,gy,z,.42,.42,.42);
 for(const s of [-1,1]){
   for(let j=0;j<3;j++)holo('box',j===1?purple:cyan,s*.40,floor+1.14+.14*j,z+.73,.28,.055,.035);
 }
 // Ceiling panels and light fixtures, attached below the existing slab.
 for(const z of [-9,-6,-3,0,3,6,9]){
   box(navy,0,ceiling-.065,z,3.2,.12,.55);
   // Emergency strips remain on for safe navigation; full lights start later.
   box(0x6b5052,0,ceiling-.14,z,2.92,.045,.30);
   power(0xd0f6ff,0,ceiling-.168,z,2.80,.025,.28);
 }
 return {floor,ceiling,width,depth,blockers,powered,hologram,rackPower};
}
