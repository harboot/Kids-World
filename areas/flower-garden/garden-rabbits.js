import {captureTransform,restoreTransform} from '../../core/scene-state.js';
import { addGroup } from '../../core/geometry.js';
import { createRabbitModel } from '../../core/objects/rabbits.js';
import { nearbyActors, findAttractionPosition } from '../../core/object-attraction.js';
import { createObjectSpawner } from '../../core/object-spawner.js';
import { createObjectAction, advanceProgress } from '../../core/object-animation.js';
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
  const droppedCarrot = carrot(scene, 0, 0, 0, true);
  droppedCarrot.name = 'Rabbit Hill dropped carrot';
  droppedCarrot.scale.setScalar(1.8);
  droppedCarrot.visible = false;
  placement?.register(droppedCarrot,.35);

  const rabbits = homes.map(([x, z, color, yaw], index) => {
    const {root,body,head,ears}=createRabbitModel(THREE,{parent:scene,mesh,facet,rounded,matte,batchParts,
      name:`Hill rabbit ${index+1}`,x,z,color,scale:layout.rabbitScale??1});
    return { x, z, yaw, root, body, head, ears, progress: 0, reaction: createObjectAction(1.6), participating: false, dragging: false, feedStartX: x, feedStartZ: z, feedTargetX: x, feedTargetZ: z };
  });

  const available = () => !signal?.aborted;
  for(const r of rabbits)placement?.register(r.root,.52,()=>r.participating?[r.root.position,new THREE.Vector3(r.x,0,r.z),new THREE.Vector3(r.feedTargetX,0,r.feedTargetZ)]:[r.root.position]);
  function constrain(point) { if (layout.constrainPosition) layout.constrainPosition(point); return point; }
  let phase = 'idle';
  let elapsed = 0;
  let feedingTime = 0;
  let feedingActive = false;
  let movingGroundCarrot = false;

  const pose = (rabbit, i, still) => poseRabbit(rabbit, i, still, {
    phase, elapsed, feedingActive, droppedCarrot, getTerrainHeight,
  });

  function dropCarrot(target, hit) {
    if (!available() || phase !== 'idle' || !plantedCarrots.includes(target.object) || !target.object.visible ||
        !hit?.point || !Number.isFinite(hit.point.x) || !Number.isFinite(hit.point.z)) return false;
    const point=placement ? placement.resolve(droppedCarrot,hit.point,{radius:.35}) : constrain(hit.point.clone());
    if(!point)return false;
    const {x,z}=point;
    spawner.consume(plantedCarrots.indexOf(target.object));
    droppedCarrot.position.set(x, getTerrainHeight(x, z) + .12, z);
    droppedCarrot.rotation.set(Math.PI / 2, 0, .35);
    droppedCarrot.visible = true;
    droppedCarrot.scale.setScalar(1.8);
    feedingActive = true;
    phase = 'waiting';
    inviteNearby();
    return true;
  }

  function inviteNearby() {
    if (phase !== 'waiting' || movingGroundCarrot) return;
    const nearby=nearbyActors(rabbits,droppedCarrot.position,{radius:layout.attractionRadius??Infinity,position:r=>r.root.position,eligible:r=>r.root.visible&&!r.dragging});
    if (!nearby.length) return;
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
    if(rabbits.some(r=>r.participating))phase='approach';
  }

  const rabbitDrags=rabbits.map((r,i)=>({
    id:'move-rabbit-'+i,sceneId:'rabbit-hill',object:r.root,dragSurface:dropSurface,constrainPosition:constrain,
    enabled:()=>available()&&(phase==='idle'||phase==='waiting'||(feedingActive&&!r.participating)),
    onDragState(active){r.dragging=active;if(active)r.reaction.reset();},
  }));
  const groundCarrot={id:'move-ground-carrot',sceneId:'rabbit-hill',object:droppedCarrot,
    enabled:()=>available()&&phase==='waiting'&&droppedCarrot.visible,
    onDragState(active){movingGroundCarrot=active;}};

  return {
    tapTargets: rabbits.map((rabbit, index) => ({
      id: 'rabbit-' + index, sceneId: 'rabbit-hill', object: rabbit.root,
      onTap() {
        if (!available() || !rabbit.root.visible || rabbit.dragging || (phase !== 'idle' && phase !== 'waiting' && (!feedingActive || rabbit.participating)) || rabbit.reaction.active) return false;
        rabbit.reaction.start();
        playCue?.([[69+index*2, { endPitch: 76+index*2, duration: .13, level: .08 }], [81+index*2, { duration: .18, level: .055 }, .10]]);
      },
    })),
    dragTargets: [...plantedCarrots.map((item, index) => ({
      id: 'rabbit-carrot-' + index, sceneId: 'rabbit-hill', object: item,
      enabled: () => available() && phase === 'idle' && spawner.ready(index),
      onDragState(active){item.rotation.x=active?Math.PI/2:0;},
    })), ...rabbitDrags, groundCarrot],
    dropZones: [{ id: 'rabbit-hill-ground', sceneId: 'rabbit-hill', object: dropSurface,
      accepts: target => phase === 'idle' && plantedCarrots.includes(target.object), onDrop: dropCarrot },
      {id:'rabbit-reposition-ground',sceneId:'rabbit-hill',object:dropSurface,
        accepts:t=>rabbitDrags.includes(t)&&t.enabled(),
        onDrop(t,hit){
          const r=rabbits[rabbitDrags.indexOf(t)];
          const p=placement ? placement.resolve(r.root,hit.point) : constrain(hit.point.clone());
          if(!p)return false;
          const {x,z}=p;
          r.x=x;r.z=z;r.reaction.reset();r.progress=0;
          pose(r,0,true);inviteNearby();return true;
        }},
        {id:'carrot-reposition-ground',sceneId:'rabbit-hill',object:dropSurface,
          accepts:t=>t===groundCarrot&&phase==='waiting',
          onDrop(t,hit){const p=placement ? placement.resolve(droppedCarrot,hit.point) : constrain(hit.point.clone());if(!p)return false;const {x,z}=p;droppedCarrot.position.set(x,getTerrainHeight(x,z)+.12,z);inviteNearby();return true;}}],
    update(dt) {
      if (!available()) return;
      elapsed += dt;
      spawner.update(dt);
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
              feedingActive = false;
              rabbits.forEach(r=>{r.participating=false;r.feedAngle=undefined;});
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
      return {phase,elapsed,feedingTime,feedingActive,carrot:captureTransform(droppedCarrot),spawner:spawner.snapshot(),
        rabbits:rabbits.map(r=>({x:r.x,z:r.z,progress:r.progress,participating:r.participating,
          feedStartX:r.feedStartX,feedStartZ:r.feedStartZ,feedTargetX:r.feedTargetX,feedTargetZ:r.feedTargetZ,
          feedAngle:r.feedAngle,feedDistance:r.feedDistance,feedDuration:r.feedDuration,reaction:r.reaction.remaining}))};
    },
    restoreState(state){
      ({phase,elapsed,feedingTime,feedingActive}=state);movingGroundCarrot=false;
      restoreTransform(droppedCarrot,state.carrot);spawner.restore(state.spawner);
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
      movingGroundCarrot = false;
      droppedCarrot.visible = false;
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
