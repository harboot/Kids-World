// Optional surprises inspired by the room's Japanese garden and tea corner.
// All animated copies are separate from service props and allocated once.
import { createSceneKit } from '../../core/scene-kit.js';
import { createMassageProps } from './family-massage-props.js';

export function attachFamilyMassagePlay(THREE, room, reducedMotion = () => false) {
  const kit = createSceneKit(THREE, room.scene, {flatShading:true});
  const props = createMassageProps(THREE, kit);
  const targets = room.tapTargets;
  const tap = id => targets.find(t=>t.id===id);
  const model = id => room.stations.find(s=>s.id===id).model;
  const effects=[];
  const smooth=t=>t*t*(3-2*t);
  function effect(id,seconds,apply,reset,sound='gong') {
    const target=tap(id);
    let time=seconds;
    target.silent=true;
    target.onTap=()=>{
      if(time<seconds || !target.object.visible) return;
      time=0;apply(0,reducedMotion());room.audio?.play(sound,target.object);
    };
    effects.push({
      update(dt){
        if(time>=seconds)return;
        time=Math.min(seconds,time+dt);
        if(time===seconds||!target.object.visible){time=seconds;reset();}
        else apply(time/seconds,reducedMotion());
      },
      reset(){time=seconds;reset();},
    });
  }
  function parade(id,name,make,positions,seconds=2.6,sound='gong'){
    const parts=positions.map((position,i)=>{
      const part=make(i);part.name=name+' '+i;part.position.set(...position);part.visible=false;
      model(id).add(part);return {part,position};
    });
    effect(id,seconds,(t,still)=>parts.forEach(({part,position:[x,y,z]},i)=>{
      const q=Math.max(0,Math.min(1,(t-i*.07)/.77)),arc=Math.sin(Math.PI*q);
      part.visible=q>0&&q<1;
      part.position.set(x+(i-1)*.12*arc,y+(still?.3:.65)*arc,z+.2*arc);
      part.rotation.y=still?0:Math.PI*2*smooth(q);
      part.rotation.z=still?0:.24*Math.sin(q*Math.PI*2);
    }),()=>parts.forEach(({part,position})=>{part.visible=false;part.position.set(...position);part.rotation.set(0,0,0);}),sound);
  }

  parade('shoe-shelf','Dancing display shoes',i=>props.shoes([0xc2382d,0xe9c9a0,0x3a2d2f][i]),[[-.38,.94,0],[0,.94,0],[.38,.94,0]],2.4,'shoes');
  parade('towel-shelf','Floating display towel',()=>props.towel(),[[-.4,1.8,0],[.1,1.8,0],[.48,1.8,0]],2.5,'towel');
  parade('hot-stone-tray','Balancing display stone',()=>props.stone(),[[-.28,.88,0],[-.1,.9,0],[.08,.88,0]],2.4,'stone');
  // An extra miniature tea set dances at the back of the table; real cups keep serving.
  parade('tea-table','Dancing display teacup',()=>props.cup(),[[-.45,.87,-.18],[0,.87,-.18],[.45,.87,-.18]],2.6,'gong');

  const ball=new THREE.SphereGeometry(.5,8,6);
  const ring=new THREE.TorusGeometry(.2,.025,6,18);
  function particles(id,name,origin,motion,{count=8,geometry=ball,scale=[.12,.12,.12],palette=[0xf4a5ba,0xffdc92,0xffffff],sound='gong'}={}){
    const parts=Array.from({length:count},(_,i)=>{
      const part=kit.mesh(geometry,kit.matte(palette[i%palette.length]),...origin,...scale,model(id));
      part.name=name+' '+i;part.visible=false;return part;
    });
    effect(id,2.7,(t,still)=>parts.forEach((part,i)=>{
      const q=(t-i*.035)/.73;part.visible=q>0&&q<1;if(part.visible)motion(part,q,i,still);
    }),()=>parts.forEach(part=>{part.visible=false;}),sound);
  }
  const blossom=(origin,radius,height)=>(part,t,i,still)=>{
    const angle=i*2.4+(still?0:t*3),arc=Math.sin(Math.PI*t);
    part.position.set(origin[0]+Math.cos(angle)*radius*arc,origin[1]+height*arc,origin[2]+Math.sin(angle)*radius*arc);
    part.rotation.z=still?0:t*Math.PI*2;
  };
  particles('foot-bath','Foot bath magic bubble',[0,.42,-.05],(part,t,i,still)=>{
    part.position.set(Math.cos(i*2.4)*.3*t,.42+(still?.25:.72*t),-.05+Math.sin(i*2.4)*.3*t);
    part.scale.setScalar(.08+.12*Math.sin(Math.PI*t));
  },{palette:[0xceeafa,0xfde3eb,0xffffff],sound:'steam'});
  particles('ikebana','Flower falling petal',[0,1.8,0],(part,t,i,still)=>{
    part.position.set(Math.cos(i*2.4)*.45*t,1.86-(still?.2:.72*t),Math.sin(i*2.4)*.28*t);
    part.rotation.set(t*3,i,still?0:t*4);
  },{scale:[.15,.045,.09]});
  particles('bonsai','Bonsai magic leaf',[0,1.2,0],blossom([0,1.1,0],.46,.5),{palette:[0x87bf64,0xd96e52,0xe5ca6a],scale:[.15,.04,.09]});
  particles('zen-garden','Zen sand ripple',[0,.22,0],(part,t,i,still)=>{
    part.position.set(0,.22+i*.015,0);part.rotation.x=Math.PI/2;
    part.scale.setScalar(.15+(still?.65:2*t));
  },{geometry:ring,count:5,scale:[.3,.3,.3],palette:[0xbdb693,0xe0c58e]});

  for(const id of ['massage-mat-a','massage-mat-b','massage-chair']){
    const parts=Array.from({length:5},(_,i)=>{
      const part=props.heart();part.name=id+' magic heart '+i;part.visible=false;model(id).add(part);return part;
    });
    const y=id==='massage-chair'?1.5:.45;
    effect(id,2.2,(t,still)=>parts.forEach((part,i)=>{
      const q=(t-i*.08)/.65;part.visible=q>0&&q<1;
      if(part.visible){part.position.set(Math.cos(i*2.4)*.38*q,y+(still?.35:.8*q),Math.sin(i*2.4)*.38*q);part.scale.setScalar(1+q*.4);}
    }),()=>parts.forEach(part=>{part.visible=false;}));
  }

  const stalks=model('bamboo').children.filter(part=>part.name==='Bamboo stalk');
  effect('bamboo',2.4,(t,still)=>stalks.forEach((part,i)=>{
    part.rotation.z=still?0:.13*Math.sin(t*Math.PI*4+i*.3)*Math.sin(Math.PI*t);
    part.rotation.x=still?0:.07*Math.sin(t*Math.PI*4+i)*Math.sin(Math.PI*t);
  }),()=>stalks.forEach(part=>part.rotation.set(0,0,0)));
  const paper=model('andon-lamp').getObjectByName('Andon paper'),original=paper.material.color.clone();
  effect('andon-lamp',3,(t,still)=>{
    paper.material.color.setHSL(still?.13:(.06+t*.9)%1,.72,.72);
  },()=>paper.material.color.copy(original));
  const paw=tap('lucky-cat').object.getObjectByName('Cat paw').parent;
  effect('lucky-cat',2.5,(t,still)=>{
    paw.rotation.z=still?-.5:-.55*Math.abs(Math.sin(t*Math.PI*4))*Math.sin(t*Math.PI);
  },()=>{paw.rotation.z=0;});

  const update=room.update,restore=room.restoreState;
  room.update=(dt,viewer)=>{update(dt,viewer);effects.forEach(e=>e.update(dt));};
  // Restore base wall/furniture state before resetting the decorative transforms.
  room.restoreState=state=>{restore(state);effects.forEach(e=>e.reset());};
  return room;
}
