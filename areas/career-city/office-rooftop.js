import { worldPoint } from './layout.js';
import { slateElevator } from './office-lobby.js';
import { curb } from './streets.js';
import { EYE_HEIGHT } from '../../core/player.js';
import { renderTree } from '../../core/objects/trees.js';
import { renderFlower, renderShrub, flowerSpecies } from '../../core/objects/vegetation.js';

const navy=0x354d5b, steel=0xaabbbd, ivory=0xe6e0cd, wood=0xb28c66, green=0x759c62;
export function addSlateRoof(city, shaft, top, crownHeight = 3.38) {
  const {part}=city, {x,z,width,depth}=shaft;
  const deck=top+.10, left=x-width/2,right=x+width/2,back=z-depth/2,front=z+depth/2;
  const blockers=[];
  const box=(t,u,y,v,w,h,d)=>part('box',t,u,y,v,w,h,d);
  const solid=(t,u,v,w,h,d)=>{
    box(t,u,deck+h/2,v,w,h,d);blockers.push({x:u,z:v,w,d});
  };
  const plane=(t,u,v,w,d,y=deck+.012)=>part('plane',t,u,y,v,w,d,1);
  box(0xc6c6b9,x,top+.05,z,width,.10,depth);
  // A low parapet with raised safety rails; blockers apply only at roof height.
  for(const edge of [left+.10,right-.10]){
    solid(ivory,edge,z,.20,.40,depth);
    blockers.push({x:edge,z,w:.23,d:depth});
    for(const h of [.75,1.17])box(navy,edge,deck+h,z,.085,.09,depth-.20);
    const n=Math.ceil((depth-.3)/1.45);
    for(let i=0;i<=n;i++)box(navy,edge,deck+.78,back+.15+i*(depth-.3)/n,.09,.80,.09);
  }
  for(const edge of [back+.10,front-.10]){
    solid(ivory,x,edge,width-.40,.40,.20);
    blockers.push({x,z:edge,w:width-.10,d:.23});
    for(const h of [.75,1.17])box(navy,x,deck+h,edge,width-.40,.09,.085);
    const n=Math.ceil((width-.4)/1.4);
    for(let i=0;i<=n;i++)box(navy,left+.20+i*(width-.4)/n,deck+.78,edge,.09,.80,.09);
  }
  // Mount solid letters directly into the windowless dark crown, on the
  // two long faces only. The rear of each extrusion meets the wall.
  const nameY=top-crownHeight/2;
  for(const side of [-1,1]){
    const u=side>0?right-.015:left+.015;
    city.lettering(u,nameY,z,depth*.76,2.12,side*Math.PI/2);
  }
  // The rooftop elevator is aligned to the ground-floor shaft. The player
  // arrives outside the closed doors and never needs to enter a cabin.
  const e=slateElevator, ew=e.width+.28, ed=e.depth+.14, ez=e.entranceZ;
  solid(0xb8c8c8,e.x,e.z,ew,2.88,ed);
  box(navy,e.x,deck+2.93,e.z,ew+.18,.13,ed+.18);
  box(navy,e.x,deck+1.35,ez+.10,2.49,2.70,.12);
  for(const side of [-1,1]){
    box(steel,side*.55,deck+1.23,ez+.185,1.07,2.38,.045);
    box(ivory,side*1.24,deck+1.32,ez+.21,.13,2.64,.09);
    box(0x788b90,side*.52,deck+1.23,ez+.215,.032,2.28,.015);
  }
  box(ivory,0,deck+2.62,ez+.21,2.48,.14,.09);
  box(navy,0,deck+2.80,ez+.16,.63,.23,.10);
  box(0x8ed7bd,0,deck+2.80,ez+.222,.34,.10,.02);
  box(steel,1.43,deck+1.20,ez+.19,.18,.36,.08);
  box(0x8ed7bd,1.43,deck+1.18,ez+.24,.09,.09,.025);
  // Garden beds line the perimeter; a central promenade stays walkable.
  plane(0x96aa84,x,1.6,width-.75,14.7);
  plane(0xd7c9ae,0,1.15,1.75,15.1,deck+.025);
  for(const side of [-1,1]){
    const u=side>0?right-.77:left+.77;
    for(const v of [-4.5,-1.0,2.5,6.0,8.4]){
      solid(ivory,u,v,.87,.34, v===8.4?1.23:2.0);
      box(0x77664d,u,deck+.355,v,.76,.03,v===8.4?1.12:1.88);
      for(let i=0;i<5;i++){
        const offset=(i-2)*.19;
        renderShrub({part},{x:u+.10*Math.sin(i*2.4),z:v+offset,base:deck+.37,
          size:.24,species:i%2?'flowering':'round',variant:i});
        renderFlower({part},{x:u+.06*Math.sin(i),z:v+offset,base:deck+.37,size:.36,
          species:flowerSpecies[(i+Math.round(v+5))%flowerSpecies.length],variant:i,yaw:i*2.4});
      }
    }
  }
  function tree(u,v,species,variant){
    solid(0x9ca89c,u,v,.91,.45,.91);
    box(0x78694f,u,deck+.46,v,.76,.035,.76);
    renderTree({part,collide:()=>{}},u,v,1.75,variant,deck+.48,species,{planter:true});
  }
  tree(left+1.05,-5.8,'cherry',1);tree(right-1.05,9.0,'cypress',2);
  function bench(u,v,side){
    for(const offset of [-.64,.64])box(navy,u,deck+.23,v+offset,.43,.42,.10);
    for(let i=0;i<3;i++)box(wood,u-.19+i*.19,deck+.45,v,.15,.08,1.52);
    for(const h of [.67,.88])box(wood,u+side*.25,deck+h,v,.075,.15,1.52);
    for(const offset of [-.64,.64])box(navy,u+side*.25,deck+.70,v+offset,.075,.60,.075);
    blockers.push({x:u,z:v,w:.57,d:1.55});
  }
  bench(left+1.75,.65,-1);bench(right-1.75,4.30,1);
  // Compact cafe corner with open walking space and city overlook.
  const tx=left+1.74,tz=7.1;
  part('pole',navy,tx,deck+.45,tz,.095,.90,.095);
  part('round',wood,tx,deck+.93,tz,.78,.10,.78);
  blockers.push({x:tx,z:tz,w:.78,d:.78});
  for(const v of [tz-.78,tz+.78]){
    solid(0x78998e,tx,v,.42,.43,.42);
    box(navy,tx,deck+.65,v+(v<tz?-.17:.17),.42,.43,.08);
  }
  part('pole',steel,tx,deck+1.37,tz,.065,2.73,.065);
  part('roof',0xe5bb82,tx,deck+2.61,tz,1.67,.46,1.67,{yaw:Math.PI/4});
  for(const side of [-1,1])for(const v of [-3.1,3.5,8.8]){
    const u=side>0?right-.34:left+.34;
    box(navy,u,deck+.28,v,.17,.56,.17);
    box(0xffedb6,u,deck+.61,v,.20,.17,.20);
    box(navy,u,deck+.72,v,.24,.06,.24);
  }
  return {deck,left,right,back,front,blockers};
}

export function slateRoofTraversal(lot, roof, {hud, reducedMotion=()=>false, onArrive=()=>{}}={}){
  const {deck,left,right,back,front,blockers}=roof;
  const c=Math.cos(lot.yaw),s=Math.sin(lot.yaw);
  const local=(x,z)=>[c*(x-lot.x)-s*(z-lot.z),s*(x-lot.x)+c*(z-lot.z)];
  const within=(u,v)=>u>=left&&u<=right&&v>=back&&v<=front;
  const onRoof=(x,z,feet)=>feet>=deck-.30&&within(...local(x,z));
  const [x,z]=worldPoint(lot,0,slateElevator.entranceZ+1.35);
  // Three.js camera looks along -Z at yaw zero; the lift opens toward
  // the lot's +Z. Face away from the lift on both arrival floors.
  const yaw=lot.yaw+Math.PI;
  let fade;
  function clearFade(){
    if(!fade)return;
    fade.overlay.remove();
    fade=undefined;
  }
  function interaction(label,base,target){
    return {label,x,z,anchorY:base+1.28,radius:1.15,
      reachable:p=>!fade&&Math.abs(p.y-base-EYE_HEIGHT)<.45,
      act({relocate,guideCamera}){
        if(fade)return;
        const destination={x,z,elevation:target,yaw,pitch:0};
        const doc=hud?.ownerDocument;
        // Headless callers can still use the same relocation contract.
        if(!doc||!guideCamera){
          relocate(destination);onArrive(target===deck);return;
        }
        const release=guideCamera(()=>{});
        if(!release)return;
        const overlay=doc.createElement('div');
        Object.assign(overlay.style,{position:'absolute',inset:'0',background:'#000',
          opacity:'0',zIndex:'9999',pointerEvents:'none'});
        overlay.setAttribute('aria-hidden','true');
        hud.appendChild(overlay);
        fade={overlay,release,guideCamera,destination,time:0,moved:false,
          out:reducedMotion()?.12:.32,hold:.16,in:reducedMotion()?.12:.42};
      }};
  }
  return {
    interactions:[interaction('Go up to rooftop',curb,deck),interaction('Go down to lobby',deck,curb)],
    update(dt){
      if(!fade)return;
      const f=fade;
      f.time+=dt;
      if(f.time<f.out){
        f.overlay.style.opacity=String(Math.min(1,f.time/f.out));return;
      }
      if(!f.moved){
        f.overlay.style.opacity='1';
        // Release the old camera and relocate while the screen is black,
        // then lock again until the fade-in finishes.
        f.release(f.destination);
        f.release=f.guideCamera(()=>{});
        f.moved=true;
        f.time=f.out;
        onArrive(f.destination.elevation===deck);
        return;
      }
      const progress=Math.max(0,(f.time-f.out-f.hold)/f.in);
      f.overlay.style.opacity=String(Math.max(0,1-progress));
      if(progress>=1){f.release?.();clearFade();}
    },
    reset(){clearFade();},
    getGroundHeight(x,z,feet){return onRoof(x,z,feet)?deck:0;},
    getCeilingHeight(x,z,feet){
      const [u,v]=local(x,z);
      if(feet<deck-.30&&Math.abs(u)<=lot.width/2&&Math.abs(v)<=lot.depth/2)return curb+4.35-.18;
      return Infinity;
    },
    blocksGround(x,z,radius,feet,from){
      if(feet<deck-.30)return false;
      const [u,v]=local(x,z);
      if(from&&onRoof(from.x,from.z,feet)&&(!within(u,v)||u<left+radius||u>right-radius||v<back+radius||v>front-radius))return true;
      if(!within(u,v))return false;
      return blockers.some(g=>Math.hypot(Math.max(0,Math.abs(u-g.x)-g.w/2),Math.max(0,Math.abs(v-g.z)-g.d/2))<radius);
    },
  };
}
