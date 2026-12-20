import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';
import { createNpcWalk } from '../../core/humanoid/walk.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';

const profiles=[
  ['Maya','female',1.55,'ponytail','#b67857','#372839','#d28c9e'],
  ['Eli','normal',1.68,'short','#e1ae83','#543c32','#65b2bf'],
  ['Sofia','female',1.62,'bun','#8e5b43','#30242a','#a797d1'],
  ['Kai','slim',1.51,'side_parted','#f0c9a3','#75543a','#ebc46e'],
  ['Noah','normal',1.72,'buzz_cut','#a96e52','#32252b','#6b9bc3'],
  ['Lina','female',1.57,'long','#e5b08c','#4e3439','#82bd93'],
];
// Disjoint sidewalk patrol sections; turn around at endpoints instead of
// teleporting. Bend toward the outside around existing lamp bases.
export const publicRoutes=Object.freeze([
  Object.freeze({min:-4.25,max:4.45}),
  Object.freeze({min:-12.35,max:-7.2}),
  Object.freeze({min:-22.2,max:-15.3}),
]);
const lampZ=[3,-5.4,-14,-22.5];
function lane(z){
  let near=Infinity;
  for(const l of lampZ)near=Math.min(near,Math.abs(z-l));
  const t=Math.max(0,Math.min(1,1-near/.72));
  return 5.94+.66*t*t*(3-2*t);
}
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

export function createCityNightPublic({THREE,scene,reducedMotion}){
  const group=new THREE.Group();group.name='City Public NPCs';scene.add(group);
  const people=profiles.map(([name,preset,height,hair,skin,hairColor,shirt],i)=>{
    const side=i%2?1:-1,route=publicRoutes[Math.floor(i/2)];
    const root=new THREE.Group();root.name='City pedestrian '+name;group.add(root);
    const rig=createHumanoidCharacter({
      version:1,id:'city-pedestrian-'+i,body:{preset,height,headSize:1.08},skin:{color:skin},
      hair:{style:hair,color:hairColor},face:{expression:'smile'},
      clothing:{top:{style:i%3===0?'jacket':'long_sleeve_shirt',color:shirt},
        bottom:{style:'trousers',color:i%2?'#4c5368':'#465b60'},footwear:{style:'shoes',color:'#4e4054'}},
    });
    root.add(rig.root);
    const walk=createNpcWalk(rig,{initialPhase:i*.19});
    const direction=i%2?-1:1,z=route.min+(route.max-route.min)*(.30+(i%2)*.38);
    root.position.set(side*lane(z),.165,z);
    root.rotation.y=direction===1?0:Math.PI;
    return {root,rig,walk,side,route,direction,z,speed:.76+i*.045,mode:'walk',
      timer:2.2+i*.65,phase:i*.75,gate:createAnimationDistanceGate(),pendingDistance:0,pendingDt:0,
      headRest:rig.joints.get('head').rotation.clone(),watchBlend:0};
  });
  let stillLast=null,clock=0;
  function update(dt,viewer){
    const still=!!reducedMotion?.(),changed=still!==stillLast;
    if(!still)clock+=dt;
    for(const p of people){
      const {root,rig,walk,side,route}=p;
      let distance=0,face=root.rotation.y;
      if(!still){
        p.timer-=dt;
        if(p.mode==='walk'){
          const oldX=root.position.x,oldZ=p.z;
          p.z=Math.max(route.min,Math.min(route.max,p.z+p.direction*p.speed*dt));
          root.position.set(side*lane(p.z),.165,p.z);
          distance=Math.hypot(root.position.x-oldX,p.z-oldZ);
          if(distance>1e-6)face=Math.atan2(root.position.x-oldX,p.z-oldZ);
          if(p.z===route.min||p.z===route.max)p.direction*=-1;
          if(p.timer<=0){p.mode='watch';p.timer=3.0+p.phase*.25;}
        }else{
          face=Math.atan2(-root.position.x,-root.position.z);
          if(p.timer<=0){p.mode='walk';p.timer=5.6+p.phase*.5;}
        }
        root.rotation.y+=angleDelta(root.rotation.y,face)*Math.min(1,dt*6);
      }
      if(still){p.pendingDistance=0;p.pendingDt=0;}
      else{p.pendingDistance+=distance;p.pendingDt+=dt;}
      p.watchBlend+=(Number(p.mode==='watch'&&!still)-p.watchBlend)*Math.min(1,dt*5);
      if(!changed&&(still||!p.gate(dt,viewer,root.position)))continue;
      walk.update(p.pendingDistance,p.pendingDt,{still});
      p.pendingDistance=p.pendingDt=0;
      const head=rig.joints.get('head');
      head.rotation.copy(p.headRest);
      if(!still){
        head.rotation.y+=.065*Math.sin(clock*1.7+p.phase);
        const b=p.watchBlend;
        rig.joints.get('rightShoulder').rotation.x-=.85*b;
        rig.joints.get('rightShoulder').rotation.z-=.30*b;
        rig.joints.get('rightElbow').rotation.x-=.54*b;
        head.rotation.x-=.06*b;
      }
    }
    stillLast=still;
  }
  update(0);
  return {group,people,update,dispose(){
    for(const p of people){p.rig.dispose();p.root.removeFromParent();}
    group.removeFromParent();
  }};
}
