// Procedural NPC motion library. Rotation offsets are radians relative to
// the canonical rest pose. World movement and interaction targets stay local.
const TAU=Math.PI*2;
const sin=Math.sin;
const wave=t=>sin(TAU*t);
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const sides=o=>o.side==='both'?['left','right']:[o.side??'right'];
const both=(p,part,x,y=0,z=0)=>{p('left'+part,x,y,z);p('right'+part,x,-y,-z);};
const arm=(p,s,x,e,z=0,w=0)=>{const sign=s==='left'?1:-1;p(s+'Shoulder',x,0,sign*z);p(s+'Elbow',e);p(s+'Wrist',w);};
const sit=(p,drop,o,t=1)=>{both(p,'Hip',-1.42*t,0,.06*t);both(p,'Knee',1.48*t);both(p,'Ankle',-.06*t);p('spine',.10*t);drop(-.43*t);};
const sleep=(p,drop,o,t=1)=>{both(p,'Hip',-.13*t,0,.05*t);both(p,'Knee',.22*t);both(p,'Shoulder',-.14*t,0,.10*t);p('head',.04*t,0,.12*t);};
const squat=(p,drop,o,t=1)=>{both(p,'Hip',-.65*t);both(p,'Knee',1.3*t);both(p,'Ankle',-.65*t);p('chest',.18*t);drop(-.22*t);};
const base=(duration,loop,sample)=>({layer:'base',duration,loop,sample});
const action=(duration,loop,sample)=>({layer:'action',duration,loop,sample});
const library={
  idle:base(3.8,true,(p,d,o,t)=>{p('chest',.014*wave(t));p('spine',0,.012*wave(t));p('head',.012*wave(t+.15));}),
  walk:base(1,true,()=>{}), // controller uses existing distance-driven walk.js
  run:base(.65,true,()=>{}), // controller uses distance-driven IK gait
  sneak:base(1.4,true,()=>{}),
  crouch:base(2.5,true,(p,d,o,t)=>squat(p,d,o,.90+.025*wave(t))),
  jump:base(.9,false,(p,d,o,t)=>{
    // Anticipate, tuck in flight, absorb landing. The area owns the arc.
    const bend=t<.22?smooth(t/.22):t<.42?1-.55*smooth((t-.22)/.20):t<.73?.45+.18*wave((t-.42)/.31):t<.85?.45+.55*smooth((t-.73)/.12):1-smooth((t-.85)/.15);
    squat(p,d,o,Math.max(0,bend));both(p,'Shoulder',-1.25*sin(Math.PI*t),0,.18);both(p,'Elbow',-.45*sin(Math.PI*t));
  }),
  sit:base(4,true,(p,d,o,t)=>{sit(p,d,o);p('chest',.025*wave(t));both(p,'Shoulder',-.32);both(p,'Elbow',-.45);}),
  stand_up:base(.85,false,(p,d,o,t)=>{sit(p,d,o,1-smooth(t));both(p,'Shoulder',-.65*sin(Math.PI*t));}),
  sleep:base(4.8,true,(p,d,o,t)=>{sleep(p,d,o);p('chest',.018*wave(t));}),
  wake_up:base(1.6,false,(p,d,o,t)=>{sleep(p,d,o,1-smooth(t));both(p,'Shoulder',-1.7*sin(Math.PI*t),0,.25*sin(Math.PI*t));both(p,'Elbow',-.5*sin(Math.PI*t));p('head',-.15*sin(Math.PI*t));}),
  kneel:base(3,true,(p,d,o,t)=>{both(p,'Hip',-.35);both(p,'Knee',1.95);both(p,'Ankle',-.7);p('chest',.12);drop(-.39);both(p,'Shoulder',-.25);both(p,'Elbow',-.7);}),
  wave:action(1.4,false,(p,d,o,t)=>{for(const s of sides(o)){arm(p,s,-1.6,-1.25,.7);p(s+'Wrist',0,0,(s==='left'?1:-1)*.55*wave(t*2));}}),
  salute:action(1.6,false,(p,d,o,t)=>{for(const s of sides(o))arm(p,s,-1.12,-1.85,.76,-.25);}),
  point:action(1.8,false,(p,d,o,t)=>{for(const s of sides(o))arm(p,s,-1.45,-.10,.14);}),
  clap:action(1.1,true,(p,d,o,t)=>{for(const s of ['left','right'])arm(p,s,-1.0,-1.15,-.22-.24*wave(t*2),-.12);}),
  talk:action(2.2,true,(p,d,o,t)=>{for(const s of sides(o))arm(p,s,-.65-.22*wave(t),-1.05-.30*wave(t+.2),.25,.22*wave(t));p('chest',0,.06*wave(t));}),
  nod:action(1.0,false,(p,d,o,t)=>p('head',.28*sin(Math.PI*t)*sin(Math.PI*t))),
  shake_head:action(1.2,false,(p,d,o,t)=>p('head',0,.42*wave(t*2)*sin(Math.PI*t))),
  pickup:action(1.25,false,(p,d,o,t)=>{const b=sin(Math.PI*t);squat(p,d,o,b*.85);both(p,'Shoulder',-1.1*b);both(p,'Elbow',-.25-.35*b);}),
  carry:action(2,true,(p,d,o,t)=>{for(const s of sides(o))arm(p,s,-.8,-1.35,-.12,.02*wave(t));}),
  push:action(1.4,true,(p,d,o,t)=>{both(p,'Shoulder',-1.32-.13*wave(t));both(p,'Elbow',-.44-.28*wave(t));p('chest',.22);}),
  pull:action(1.4,true,(p,d,o,t)=>{both(p,'Shoulder',-.95-.25*wave(t));both(p,'Elbow',-1.1-.55*wave(t));p('chest',-.12+.12*wave(t));}),
  hammer:action(.85,true,(p,d,o,t)=>{for(const s of sides(o))arm(p,s,-.85-.95*(.5+.5*wave(t)),-.55-.8*(.5+.5*wave(t)),.12);p('chest',.09*wave(t));}),
  sweep:action(1.7,true,(p,d,o,t)=>{arm(p,'left',-.72,-1.05,.15,.15);arm(p,'right',-.95,-.8,.24,-.18);p('chest',.16,.23*wave(t));p('leftShoulder',-.72,.22*wave(t),.15);p('rightShoulder',-.95,.22*wave(t),-.24);}),
  stir:action(1.35,true,(p,d,o,t)=>{for(const s of sides(o)){arm(p,s,-.72,-1.18,.18,.30*wave(t));p(s+'Shoulder',-.72+.12*wave(t),.16*wave(t+.25),s==='left'?.18:-.18);}}),
  cheer:action(1.7,false,(p,d,o,t)=>{both(p,'Shoulder',-2.25,0,.48);both(p,'Elbow',-.4-.3*wave(t*2));p('chest',-.12);}),
  surprised:action(1.2,false,(p,d,o,t)=>{both(p,'Shoulder',-1.15,0,.68);both(p,'Elbow',-1.55);p('head',-.2);p('chest',-.12);}),
  scared:action(2,true,(p,d,o,t)=>{both(p,'Shoulder',-1.2,0,.18);both(p,'Elbow',-2.0);p('head',.18,.035*wave(t*7));p('chest',.16);}),
  dance:action(2.4,true,(p,d,o,t)=>{p('hips',0,.2*wave(t),.12*wave(t));p('chest',0,-.22*wave(t),-.10*wave(t));for(const s of ['left','right']){const q=s==='left'?1:-1;arm(p,s,-.95-.65*q*wave(t),-1.05,.6);p(s+'Hip',-.17-.15*q*wave(t));p(s+'Knee',.38+.22*q*wave(t));}drop(-.07);}),
  freeze:{layer:'control',duration:0,loop:false,sample:()=>{}},
};
export const NPC_ANIMATIONS=Object.freeze(Object.fromEntries(Object.entries(library).map(([id,def])=>[id,Object.freeze(def)])));
export const NPC_ANIMATION_NAMES=Object.freeze(Object.keys(NPC_ANIMATIONS));
