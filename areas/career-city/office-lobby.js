import { curb } from './streets.js';
import { face } from './facade.js';

// Local +Z faces the street. Keep these coordinates available for the
// rooftop interaction; both doors share the same local anchor.
export const slateElevator = Object.freeze({ x: 0, z: -8.1, width: 2.8, depth: 3.0, entranceZ: -6.6 });
const stone=0x66778b, ivory=0x435370, navy=0x1c304d, steel=0x9bafc5, glass=0x347ba3,
  wood=0x956943, teal=0x087c9a, graphite=0x17283b, white=0xdbe6ec;
const cyan=0x53f5ff,purple=0xd65aff,warm=0xffdfac;

export function addSlateLobby(city, width, depth, design) {
  const {part,collide}=city, front=depth/2, back=-front;
  const top=curb+design.lobby, t=.26, left=-width/2, right=width/2;
  const box=(c,x,y,z,w,h,d)=>part('box',c,x,y,z,w,h,d);
  const light=(c,x,y,z,w,h,d,o={})=>part('box',c,x,y,z,w,h,d,{...o,unlit:true});
  function diamond(draw,u,y,v,size,color=cyan){
    for(const [a,b] of [[[0,-1],[1,0]],[[1,0],[0,1]],[[0,1],[-1,0]],[[-1,0],[0,-1]]]){
      draw('box',color,u+(a[0]+b[0])*size/2,y+(a[1]+b[1])*size/2,v,Math.SQRT2*size-.025,.075,.035,{roll:Math.atan2(b[1]-a[1],b[0]-a[0]),unlit:true});
    }
  }
  const solid=(c,x,z,w,h,d)=>{
    box(c,x,curb+h/2,z,w,h,d);collide(x,z,w,d,curb+h);
  };
  const wall=(c,x,z,w,d,base=curb,end=top,blocks=true)=>{
    box(c,x,(base+end)/2,z,w,end-base,d);
    if(blocks)collide(x,z,w,d,end);
  };
  const plane=(c,x,z,w,d,y=curb+.012)=>part('plane',c,x,y,z,w,d,1);
  // A real walkable shell, not a solid tower block behind a decorative door.
  box(stone,0,curb/2,0,width,curb,depth);
  collide(0,0,width,depth,curb);
  // Side walls terminate at the corner cladding rather than sharing an
  // exposed coplanar face with the front mullions.
  const sideEnd=front-.32;
  for(const x of [left+t/2,right-t/2])wall(ivory,x,(back+sideEnd)/2,t,sideEnd-back);
  wall(ivory,0,back+t/2,width-2*t,t);
  // Ceiling is the underside of the upper storeys.
  box(0x394860,0,top-.09,0,width-2*t,.18,depth-2*t);
  // Continuous central path from the double-width street entry to the lift.
  plane(0x293f5d,0,2.3,2.15,18.1);
  for(const x of [-1.17,1.17])light(cyan,x,curb+.024,2.3,.055,.016,18.1);
  for(let z=-11;z<=11;z+=2)for(const x of [-2.55,2.55]){
    plane(z%4===1?0x77879c:0x8998a9,x,z,2.52,1.97,curb+.009);
  }
  // Front wall with actual window glazing and a permanently open doorway.
  const door=2.4, jamb=.18, paneTop=3.28;
  for(const side of [-1,1]){
    const a=door/2+jamb,b=width/2-t,span=b-a,x=side*(a+b)/2;
    wall(stone,x,front-t/2,span,t,curb,curb+.36,false);
    wall(navy,side*(door/2+jamb/2),front-.10,jamb,.28,curb,top);
    wall(navy,side*(width/2-.12),front-.14,.34,.36,curb,top);
    wall(ivory,x,front-t/2,span,t,paneTop,top,false);
    if(city.glaze)city.glaze(x,(curb+.36+paneTop)/2,front-.12,span-.025,paneTop-curb-.36,.055);
    else box(glass,x,(curb+.36+paneTop)/2,front-.12,span-.025,paneTop-curb-.36,.055);
    collide(x,front-.12,span,.18,top);
    for(const y of [curb+.37,1.45,paneTop])box(navy,x,y,front-.075,span-.025,.065,.13);
    box(navy,x,(paneTop+curb+.36)/2,front-.055,.07,paneTop-curb-.40,.14);
    // Fixed open door leaves beside the opening, not across its path.
    box(steel,side*1.28,1.42,front+.39,.075,2.60,.66);
    box(navy,side*1.28,1.42,front+.75,.12,2.60,.07);
    box(steel,side*1.18,1.38,front+.55,.12,.30,.07);
  }
  wall(ivory,0,front-t/2,door,t,2.92,top,false);
  box(navy,0,2.91,front+.10,2.73,.14,.23);
  box(navy,0,3.37,front+.61,4.2,.21,1.45);
  box(steel,0,3.49,front+.61,4.4,.07,1.58);
  for(const x of [-1.50,1.50])light(warm,x,3.23,front+.53,.24,.065,.38);
  light(cyan,0,3.37,front+1.35,4.10,.09,.04);
  for(const x of [-1.65,1.65])light(purple,x,3.244,front+.83,.20,.035,.65);
  // Internal wall finishes and evenly spaced ceiling lighting.
  for(const side of [-1,1]){
    const x=side*(width/2-t-.02);
    box(navy,x,curb+.18,0,.055,.34,depth-2*t);
    // Inset wall panels, amber slats and continuous cyan ceiling edge.
    const inner=side*(width/2-t);
    for(const z of [-10,-5,0,5,10]){
      box(0x30435e,inner-side*.035,2.20,z,.065,2.92,3.72);
      light(warm,inner-side*.083,3.63,z,.025,.055,3.52);
    }
    for(const z of [-5.9,3.6,8.3]){
      for(let n=0;n<5;n++){
        const v=z+n*.17;
        // Reception sign owns this wall bay; no wood slats intersect it.
        if(side===1&&Math.abs(v-7.95)<1.50)continue;
        box(wood,inner-side*.09,2.14,v,.12,2.84,.105);
      }
    }
    light(cyan,inner-side*.20,top-.32,0,.095,.065,depth-2*t-.36);

  }
  for(const z of [-9,-5,-1,3,7,11])for(const x of [-1.9,1.9]){
    box(steel,x,top-.25,z,1.28,.11,.43);
    light(warm,x,top-.32,z,1.15,.045,.32);
  }
  // Suspended concentric ring fixtures, using the existing batched torus.
  for(const z of [6.3,-1.8]){
    for(const [diameter,drop] of [[2.65,.44],[1.73,.57],[.88,.68]]){
      part('tire',warm,0,top-drop,z,diameter,diameter,.24,{pitch:Math.PI/2,unlit:true});
    }
    for(const x of [-.86,.86])box(steel,x,top-.30,z,.035,.27,.035);
  }
  // Flat entry mat and diamond floor inlays: no raised collision surfaces.
  plane(0x162c49,0,9.55,2.0,1.60,curb+.029);
  for(const z of [9.55,2.9])for(const [dx,dz,yaw] of [[-.29,-.29,Math.PI/4],[.29,-.29,-Math.PI/4],[.29,.29,Math.PI/4],[-.29,.29,-Math.PI/4]]){
    light(cyan,dx,curb+.045,z+dz,.78,.014,.06,{yaw});
  }
  function plant(x,z){
    solid(0xd7e2e8,x,z,.52,.46,.52);
    part('round',0x544f40,x,curb+.47,z,.43,.05,.43);
    part('pole',0x657654,x,curb+.80,z,.075,.67,.075);
    for(let i=0;i<7;i++){
      const a=i*2.4;
      part('crown',i%2?0x6c9b66:0x4e855c,x+Math.cos(a)*.19,curb+.74+i*.075,z+Math.sin(a)*.19,.37,.39,.37);
    }
  }
  // Reception desk, workstation and visitor accessories.
  const dx=2.38,dz=6.0;
  solid(0x738ba6,dx,dz,2.06,.95,1.03);
  box(white,dx,curb+.99,dz,2.16,.08,1.14);
  box(navy,dx,curb+.52,dz+.54,1.94,.62,.055);
  // Layered geometric front panel and continuous illuminated chevron.
  const deskFace=face(part,dx,dz+.60,0);
  const points=[[-.89,.77],[-.65,.77],[-.40,.39],[.40,.39],[.65,.77],[.89,.77]];
  for(let j=1;j<points.length;j++){
    const [a,b]=[points[j-1],points[j]],u=b[0]-a[0],v=b[1]-a[1];
    deskFace('box',cyan,(a[0]+b[0])/2,curb+(a[1]+b[1])/2,.025,Math.hypot(u,v)-.012,.065,.025,{roll:Math.atan2(v,u),unlit:true});
  }
  light(warm,dx,curb+.105,dz+.57,1.87,.055,.035);
  const feature=face(part,width/2-t,7.95,-Math.PI/2);
  feature('box',navy,0,2.58,.14,2.75,1.80,.10);
  diamond(feature,0,2.85,.215,.47);
  city.sign('HARBOOT',navy,width/2-t-.225,2.12,7.95,2.2,.35,512,80,-Math.PI/2);
  box(graphite,dx-.34,curb+1.23,dz-.10,.65,.40,.10);
  box(glass,dx-.34,curb+1.23,dz-.164,.55,.31,.025);
  box(steel,dx-.34,curb+1.025,dz-.10,.22,.09,.20);
  box(graphite,dx-.34,curb+1.04,dz-.34,.48,.032,.15);
  box(white,dx+.52,curb+1.04,dz+.14,.29,.045,.36);
  box(graphite,dx+.66,curb+1.10,dz-.23,.24,.14,.22);
  solid(teal,dx,4.90,.51,.46,.51);
  box(navy,dx,curb+.75,4.67,.51,.43,.10);
  // Waiting lounges along the walls, with open central circulation.
  function sofa(x,z,side){
    solid(teal,x,z,.82,.47,2.12);
    box(0x23a8bc,x,curb+.52,z,.69,.10,1.94);
    box(navy,x+side*.35,curb+.78,z,.17,.59,2.12);
    for(const offset of [-.96,.96])box(navy,x,curb+.66,z+offset,.82,.32,.18);
    for(const offset of [-.49,.49])box(offset<0?0xf3c46d:0x9ee9e8,x+side*.12,curb+.77,z+offset,.31,.39,.57);
    for(const offset of [-.70,.70])box(graphite,x,curb+.06,z+offset,.64,.12,.16);
  }
  function table(x,z){
    solid(navy,x,z,.65,.43,1.28);
    box(white,x,curb+.47,z,.72,.08,1.36);
    for(const side of [-1,1])light(warm,x+side*.33,curb+.15,z,.025,.055,1.17);
    box(white,x,curb+.53,z-.30,.25,.03,.36);
    box(0x75949b,x+.05,curb+.55,z-.28,.25,.035,.31);
    part('round',0x93a8a7,x,curb+.58,z+.36,.15,.14,.15);
  }
  for(const [x,z] of [[-2.55,5.3],[2.55,-1.8],[-2.55,-1.8]])plane(0x514473,x,z,1.95,2.83,curb+.021);
  sofa(-2.96,5.3,-1);table(-1.95,5.3);
  sofa(2.96,-1.8,1);table(1.95,-1.8);
  sofa(-2.96,-1.8,-1);table(-1.95,-1.8);
  for(const [x,z] of [[-2.9,9.5],[2.9,9.5],[-2.9,-4.6],[2.9,-4.6]])plant(x,z);
  // Decorative wall display with abstract information instead of excess text.
  for(const [side,z] of [[-1,1.7],[1,1.7]]){
    const x=side*(width/2-t-.045);
    box(navy,x,2.1,z,.085,1.38,1.84);
    box(0x162e56,x-side*.054,2.1,z,.028,1.22,1.66);
    const draw=face(part,x,z,-side*Math.PI/2);
    diamond(draw,-.44,2.1,.085,.28);
    for(let i=0;i<3;i++)light(i===1?purple:cyan,x-side*.082,1.83+i*.19,z+side*.28,.015,.055,.48);
  }
  // Closed elevator doors are the interaction point for instant travel.
  const e=slateElevator, ew=e.width, ed=e.depth;
  for(const x of [-ew/2+.10,ew/2-.10])wall(stone,x,e.z,.20,ed);
  wall(stone,0,e.z-ed/2+.10,ew,.20);
  const ez=e.entranceZ;
  box(navy,0,curb+1.38,ez,ew,2.76,.23);
  collide(0,ez,ew,.23,curb+2.76);
  for(const side of [-1,1]){
    box(steel,side*.55,curb+1.26,ez+.13,1.07,2.42,.065);
    box(ivory,side*1.20,curb+1.38,ez+.16,.14,2.76,.13);
    box(0x8e9fa3,side*.52,curb+1.26,ez+.176,.035,2.34,.018);
  }
  box(navy,0,curb+2.68,ez+.16,2.53,.18,.14);
  light(cyan,0,curb+2.68,ez+.245,2.45,.065,.035);
  for(const side of [-1,1])light(cyan,side*1.20,curb+1.38,ez+.243,.055,2.48,.03);
  box(navy,0,curb+2.99,ez+.09,.78,.31,.12);
  light(cyan,0,curb+3.00,ez+.158,.39,.13,.025);
  box(steel,1.53,curb+1.20,ez+.08,.24,.48,.13);
  part('round',0x80c8a6,1.53,curb+1.25,ez+.16,.09,.035,.09,{pitch:Math.PI/2});
  part('round',graphite,1.53,curb+1.08,ez+.16,.09,.035,.09,{pitch:Math.PI/2});
  // Side wall segments visually finish the lift hall. Mount the service
  // panels on their ROOM-facing surface rather than behind the walls.
  for(const side of [-1,1]){
    box(ivory,side*2.45,curb+1.80,ez-.03,1.9,3.60,.20);
    collide(side*2.45,ez-.03,1.9,.20,curb+3.60);
    box(navy,side*2.45,curb+1.66,ez+.115,1.62,2.62,.09);
    box(steel,side*2.45,curb+2.92,ez+.18,1.50,.095,.045);
    light(cyan,side*2.45,curb+2.92,ez+.211,1.40,.045,.025);
    if(side===1){
      box(graphite,2.45,curb+1.94,ez+.18,1.26,.96,.055);
      for(let j=0;j<4;j++){
        box(0x44647a,2.45,curb+1.62+j*.20,ez+.22,1.05,.13,.028);
        light(j%2?purple:cyan,2.83,curb+1.62+j*.20,ez+.245,.12,.045,.022);
      }
      city.sign('SYSTEM STATUS',navy,2.45,curb+2.59,ez+.204,1.36,.23,512,64);
      for(let j=0;j<3;j++)box(steel,2.45,curb+.75+j*.15,ez+.205,1.06,.065,.045);
    }else city.sign('POWER SUPPLY',navy,-2.45,curb+2.59,ez+.204,1.36,.23,512,64);
  }
}
