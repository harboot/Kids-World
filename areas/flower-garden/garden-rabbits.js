import {captureTransform,restoreTransform} from '../../core/scene-state.js';
import { addGroup } from '../../core/geometry.js';
import { createRabbitModel } from '../../core/objects/rabbits.js';
import { nearbyActors, findAttractionPosition } from '../../core/object-attraction.js';
import { createObjectSpawner } from '../../core/object-spawner.js';
import { createObjectAction, advanceProgress } from '../../core/object-animation.js';
import { createCarry } from '../../core/shop/carry.js';
import { createCarrotBuilder } from './rabbit-hill-carrots.js';
import { poseRabbit } from './rabbit-hill-rabbit-pose.js';

export function addRabbits(THREE, { scene, mesh, facet, matte, getTerrainHeight,
  signal, reducedMotion, batchParts, playCue, layout }) {
  const { homes, dropSurface, placement } = layout;
  const rounded = new THREE.SphereGeometry(1, 9, 7);
  const carrot = createCarrotBuilder(THREE, { mesh, facet, matte, batchParts });

  // Large, reachable carrots in the foreground of the fixed Rabbit Hill shot.
  const supply = addGroup(THREE, scene, 'Rabbit Hill carrot supply');
  const plantedCarrots = [-.78, 0, .78].map(dx => {
    const x = layout.supplyX + dx, z = layout.supplyZ;
    const item = carrot(supply, x, getTerrainHeight(x, z) - .11, z);
    item.rotation.set(0, 0, 0);
    item.scale.setScalar(2.05);
    return item;
  });
  const spawner=createObjectSpawner(plantedCarrots,{delay:layout.regrowSeconds??8,scale:2.05});
  const carrots = Array.from({length:3},(_,i)=>{
    const object=carrot(scene,0,0,0,true);
    object.name=i===0?'Rabbit Hill dropped carrot':'Rabbit Hill dropped carrot '+i;
    object.scale.setScalar(1.8);object.visible=false;placement?.register(object,.35);
    return object;
  });
  let droppedCarrot=carrots[0],pendingCarrots=[],flying=0;
  const carry=createCarry(THREE,scene,{reducedMotion:()=>reducedMotion?.()??false,seconds:.7});
  const movingGroundCarrots=new Set();

  const rabbits = homes.map(([x, z, color, yaw], index) => {
    const {root,body,head,ears}=createRabbitModel(THREE,{parent:scene,mesh,facet,rounded,matte,batchParts,
      name:`Hill rabbit ${index+1}`,x,z,color,scale:layout.rabbitScale??1});
    return { x, z, yaw, root, body, head, ears, progress: 0, reaction: createObjectAction(1.6), participating: false, dragging: false, feedStartX: x, feedStartZ: z, feedTargetX: x, feedTargetZ: z };
  });

  function clearFlights(){carry.clear();flying=0;for(const c of carrots)if(!c.parent)scene.add(c);}
  const available = () => !signal?.aborted;
  for(const r of rabbits)placement?.register(r.root,.52,()=>r.participating?[r.root.position,new THREE.Vector3(r.x,0,r.z),new THREE.Vector3(r.feedTargetX,0,r.feedTargetZ)]:[r.root.position]);
  function constrain(point) { if (layout.constrainPosition) layout.constrainPosition(point); return point; }
  let phase = 'idle';
  let elapsed = 0;
  let feedingTime = 0;
  let feedingActive = false;


  const pose = (rabbit, i, still) => poseRabbit(rabbit, i, still, {
    phase, elapsed, feedingActive, droppedCarrot, getTerrainHeight,
  });

  // Tapping a carrot sends it hopping to a free spot in front of its rabbit (the same index), where it is eaten.
  const spots=[[0,1.02],[1.02,0],[-1.02,0],[0,-1.02],[.75,.75],[-.75,.75],[0,1.5],[1.5,0],[-1.5,0]];
  function tapCarrot(index) {
    const planted=plantedCarrots[index];
    if (!available() || pendingCarrots.length+flying>=3 || !planted?.visible || !spawner.ready(index)) return false;
    const item=carrots.find(c=>!pendingCarrots.includes(c)&&!c.visible);if(!item)return false;
    const owner=rabbits[index%rabbits.length].root.position;
    let point=null;
    for(const [dx,dz] of spots){
      const want=new THREE.Vector3(owner.x+dx,0,owner.z+dz);
      point=placement ? placement.resolve(item,want,{radius:.35}) : constrain(want);
      if(point)break;
    }
    if(!point||!spawner.consume(index))return false;
    const {x,z}=point,from=planted.getWorldPosition(new THREE.Vector3());
    item.rotation.set(Math.PI/2,0,.35);item.visible=true;item.scale.setScalar(1.8);flying++;
    carry.fly(item,from,out=>out.set(x,getTerrainHeight(x,z)+.12,z),()=>{
      flying--;item.position.set(x,getTerrainHeight(x,z)+.12,z);pendingCarrots.push(item);
      if(phase==='idle')phase='waiting';
      inviteNearby();
    },{keep:true,arc:.9});
    return true;
  }

  function inviteNearby() {
    if (phase !== 'waiting') return;
    // First reachable carrot in placement order. An unreachable carrot does not block the others.
    for(const item of pendingCarrots){
    if(movingGroundCarrots.has(item))continue;
    const nearby=nearbyActors(rabbits,item.position,{radius:layout.attractionRadius??Infinity,position:r=>r.root.position,eligible:r=>r.root.visible&&!r.dragging});
    if (!nearby.length) continue;
    droppedCarrot=item;
    rabbits.forEach(r=>{r.participating=false;});
    for(const r of nearby){
      const sx=r.root.position.x,sz=r.root.position.z;
      const chosen=findAttractionPosition(THREE,{
        origin:r.root.position,target:droppedCarrot.position,radius:layout.feedingRadius??.85,
        immediateReach:true,ground:getTerrainHeight,constrain,
        free:to=>!placement||placement.free(r.root,to,.52),
      });
      if(!chosen)continue;
      r.participating=true;r.feedStartX=sx;r.feedStartZ=sz;
      r.feedTargetX=chosen.to.x;r.feedTargetZ=chosen.to.z;r.feedAngle=chosen.turn;r.feedDistance=chosen.d;
      r.reaction.reset();r.progress=chosen.immediate?1:0;
      r.feedDuration=Math.max(.18,Math.hypot(chosen.to.x-sx,chosen.to.z-sz)/1.15);
    }
    if(rabbits.some(r=>r.participating)){feedingActive=true;phase='approach';return;}
    }
  }

  const rabbitDrags=rabbits.map((r,i)=>({
    id:'move-rabbit-'+i,sceneId:'rabbit-hill',object:r.root,dragSurface:dropSurface,constrainPosition:constrain,
    enabled:()=>available()&&(phase==='idle'||phase==='waiting'||(feedingActive&&!r.participating)),
    onDragState(active){r.dragging=active;if(active)r.reaction.reset();},
  }));
  return {
    tapTargets: rabbits.map((rabbit, index) => ({
      id: 'rabbit-' + index, sceneId: 'rabbit-hill', object: rabbit.root,
      onTap() {
        if (!available() || !rabbit.root.visible || rabbit.dragging || (phase !== 'idle' && phase !== 'waiting' && (!feedingActive || rabbit.participating)) || rabbit.reaction.active) return false;
        rabbit.reaction.start();
        playCue?.([[69+index*2, { endPitch: 76+index*2, duration: .13, level: .08 }], [81+index*2, { duration: .18, level: .055 }, .10]]);
      },
    })).concat(plantedCarrots.map((item, index) => ({
      id: 'tap-rabbit-carrot-' + index, sceneId: 'rabbit-hill', object: item, silent: true,
      enabled: () => available() && pendingCarrots.length+flying<3 && spawner.ready(index),
      onTap: () => tapCarrot(index),
    }))),
    dragTargets: [...rabbitDrags],
    dropZones: [{id:'rabbit-reposition-ground',sceneId:'rabbit-hill',object:dropSurface,
        accepts:t=>rabbitDrags.includes(t)&&t.enabled(),
        onDrop(t,hit){
          const r=rabbits[rabbitDrags.indexOf(t)];
          const p=placement ? placement.resolve(r.root,hit.point) : constrain(hit.point.clone());
          if(!p)return false;
          const {x,z}=p;
          r.x=x;r.z=z;r.reaction.reset();r.progress=0;
          pose(r,0,true);inviteNearby();return true;
        }},
      ],
    update(dt) {
      if (!available()) return;
      elapsed += dt;
      spawner.update(dt);carry.update(dt);
      const still = reducedMotion?.();
      if (phase === 'waiting') inviteNearby();
      if (phase === 'approach' || phase === 'return') {
        const toward = phase === 'approach';
        let arrived = true;
        rabbits.forEach(rabbit => {
          if (feedingActive && !rabbit.participating) return;
          const { progress } = rabbit;
          const x = rabbit.feedStartX, z = rabbit.feedStartZ;
          const tx = rabbit.feedTargetX, tz = rabbit.feedTargetZ;
          const noTravel=Math.hypot(tx-x,tz-z)<=.22;
          const duration=rabbit.feedDuration??1;
          const next = still||noTravel ? Number(toward) : advanceProgress(progress,dt,duration,toward?1:-1);
          rabbit.progress = next;
          if (rabbit.progress !== Number(toward)) arrived = false;
        });
        if (arrived) {
          phase = toward ? 'eat' : 'idle';
          if (toward) {
            feedingTime = 0;
            playCue?.([[82,{wave:'noise',q:1.1,endPitch:71,duration:.13,level:.10}],
              [79,{wave:'noise',q:1.2,duration:.12,level:.085},.22],
              [76,{wave:'noise',q:1,endPitch:67,duration:.14,level:.075},.47],
              [72,{duration:.18,level:.055},.65]]);
          } else {
            if (feedingActive) {
              droppedCarrot.visible = false;
              pendingCarrots=pendingCarrots.filter(c=>c!==droppedCarrot);
              feedingActive = false;
              rabbits.forEach(r=>{r.participating=false;r.feedAngle=undefined;});
              if(pendingCarrots.length)phase='waiting';
            }
          }
        }
      } else if (phase === 'eat') {
        feedingTime += dt;
        if (feedingActive) {
          droppedCarrot.scale.setScalar(Math.max(.05, 1.8 * (1 - feedingTime / 2.15)));
          droppedCarrot.visible = feedingTime < 2.15;
        }
        if (feedingTime >= 2.55) {
          if (feedingActive) rabbits.filter(r=>r.participating).forEach(rabbit => { rabbit.feedStartX = rabbit.x; rabbit.feedStartZ = rabbit.z;
            const a0=Math.atan2(rabbit.x-droppedCarrot.position.x,rabbit.z-droppedCarrot.position.z);
            const a1=Math.atan2(rabbit.feedTargetX-droppedCarrot.position.x,rabbit.feedTargetZ-droppedCarrot.position.z);
            rabbit.feedAngle=Math.atan2(Math.sin(a1-a0),Math.cos(a1-a0)); });
          phase = 'return';
        }
      }
      rabbits.forEach((rabbit, index) => {
        if(!rabbit.root.visible)return;
        rabbit.reaction.update(dt);
        pose(rabbit, index, still);
      });
    },
    captureState(){
      return {phase,elapsed,feedingTime,feedingActive,carrots:carrots.map(captureTransform),pending:pendingCarrots.map(c=>carrots.indexOf(c)),active:carrots.indexOf(droppedCarrot),spawner:spawner.snapshot(),
        rabbits:rabbits.map(r=>({x:r.x,z:r.z,progress:r.progress,participating:r.participating,
          feedStartX:r.feedStartX,feedStartZ:r.feedStartZ,feedTargetX:r.feedTargetX,feedTargetZ:r.feedTargetZ,
          feedAngle:r.feedAngle,feedDistance:r.feedDistance,feedDuration:r.feedDuration,reaction:r.reaction.remaining}))};
    },
    restoreState(state){
      ({phase,elapsed,feedingTime,feedingActive}=state);clearFlights();movingGroundCarrots.clear();
      carrots.forEach((c,i)=>restoreTransform(c,state.carrots[i]));pendingCarrots=state.pending.map(i=>carrots[i]);droppedCarrot=carrots[state.active];spawner.restore(state.spawner);
      rabbits.forEach((r,i)=>{
        const {reaction,...fields}=state.rabbits[i];Object.assign(r,fields);r.dragging=false;r.reaction.restore(reaction);
        if(r.root.visible)pose(r,i,reducedMotion?.());
      });
    },
    reset() {
      phase = 'idle';
      elapsed = 0;
      feedingTime = 0;
      feedingActive = false;
      clearFlights();movingGroundCarrots.clear();pendingCarrots=[];droppedCarrot=carrots[0];
      carrots.forEach(c=>c.visible=false);
      spawner.reset();
      rabbits.forEach((rabbit, index) => {
        rabbit.x=homes[index][0];rabbit.z=homes[index][1];
        rabbit.progress = 0;
        rabbit.reaction.reset();
        rabbit.participating=false;rabbit.dragging=false;rabbit.feedAngle=undefined;
        pose(rabbit, index, true);
      });
    },
  };
}
