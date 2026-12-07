import {addGroup} from '../../core/geometry.js';
import {captureTransform,restoreTransform} from '../../core/scene-state.js';
import {distanceXZ} from '../../core/object-attraction.js';
import {createCarrotBuilder} from './rabbit-hill-carrots.js';

const sceneId='vegetable-garden',capacity=6,clamp=x=>Math.max(0,Math.min(1,x));
const slots=[[-.25,.28,-.17],[0,.28,-.17],[.25,.28,-.17],[-.25,.31,.15],[0,.31,.15],[.25,.31,.15]];

// One bounded pool of independent world-space produce; moving a crop never
// moves its fallen fruit. Basket displays are separate, reusable visual slots.
export function createVegetableHarvest(THREE,{scene,inventory,ground,template,surface,cue=()=>{}}){
  const fruits=[],tapTargets=[],dragTargets=[],dropZones=[],prototypes=new Map();
  const scratch=new THREE.Vector3(),world=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();
  const baskets=inventory.records.filter(r=>r.kind==='basket').map(rec=>({
    rec,contents:rec.object.getObjectByName('Harvest contents'),types:[],visuals:[],
  }));
  const basketAvailable=b=>b.rec.object.visible&&b.types.length<capacity;
  const availableBasket=()=>baskets.find(basketAvailable);
  function refreshBasket(b){
    b.contents.visible=b.types.length>0;
    for(let i=0;i<b.visuals.length;i++)for(const [type,visual] of b.visuals[i])visual.visible=b.types[i]===type&&!fruits.some(f=>f.state==='collect'&&f.basket===b&&f.slot===i);
  }
  function register({id,type,source,owner,landingHeight=.17,onCollected=()=>{},onFailed=()=>{},canRegrow=true}){
    source.updateWorldMatrix(true,true);source.matrixWorld.decompose(world,q,s);
    const object=source.clone(true);object.name='Falling '+source.name;
    scene.add(object);object.position.copy(world);object.quaternion.copy(q);object.scale.copy(s);object.visible=false;
    if(!prototypes.has(type))prototypes.set(type,object);
    const f={id,type,source,owner,object,landingHeight,onCollected,onFailed,canRegrow,
      state:'branch',time:0,delay:0,start:new THREE.Vector3(),end:new THREE.Vector3(),dragging:false};
    const target={id:'move-vegetable-harvest-'+id,sceneId,object,guideGesture:'drag',
      enabled:()=>f.state==='ground',
      onDragState(active){f.dragging=active;},
      guideRepeat:()=>f.state==='ground'&&!!availableBasket(),
      get guideDestination(){return f.state==='ground'?availableBasket()?.rec.object:undefined;}};
    f.target=target;fruits.push(f);dragTargets.push(target);
    return f;
  }
  function release(f,delay=0){
    if(f.state!=='branch'||!f.source.visible||!f.owner.visible)return false;
    f.state='queued';f.delay=delay;f.time=0;return true;
  }
  function resolveLanding(f,point){
    // Fruit is not a solid obstacle to dragging the basket or other props.
    // Find a separate landing spot without stacking fruit on top of each other.
    const p=new THREE.Vector3(),base=template.constrainPosition(point.clone(),.24);
    const fits=()=>inventory.placement.free(f.object,p,.20)&&fruits.every(other=>other===f||
      !['ground','fall'].includes(other.state)||distanceXZ(p,other.state==='fall'?other.end:other.object.position)>=.40);
    for(let ring=0;ring<=9;ring++)for(let k=0;k<(ring?16:1);k++){
      const a=k*Math.PI/8;
      p.set(base.x+Math.cos(a)*ring*.28,0,base.z+Math.sin(a)*ring*.28);
      template.constrainPosition(p,.24);
      p.x=Math.max(-(template.arena.perspectiveOriginZ-p.z)*.68+.30,Math.min((template.arena.perspectiveOriginZ-p.z)*.68-.30,p.x));
      if(fits())return p;
    }
    return null;
  }
  function launch(f){
    f.source.updateWorldMatrix(true,true);f.source.matrixWorld.decompose(f.start,q,s);
    f.object.position.copy(f.start);f.object.quaternion.copy(q);f.object.scale.copy(s);
    const center=f.owner.position;
    // Prefer a visible, free patch on the camera side. Keep fruit outside the
    // parent footprint; use the same terrain placement policy as the queue.
    const i=fruits.indexOf(f),angle=(i%5-2)*.32;
    const reach=f.type==='apple'?2.35:1.35;
    scratch.set(center.x+Math.sin(angle)*reach+(i%3-1)*.3,0,center.z+Math.cos(angle)*reach);
    const candidate=resolveLanding(f,scratch);
    if(!candidate){f.state='branch';f.time=0;f.onFailed();return false;}
    f.end.copy(candidate);
    f.end.y=ground(f.end.x,f.end.z)+f.landingHeight;
    f.source.visible=false;f.object.visible=true;f.state='fall';f.time=0;return true;
  }
  function collect(f,b,hit){
    if(!f||f.state!=='ground'||!basketAvailable(b))return false;
    if(hit?.point)f.start.copy(hit.point);else f.start.copy(f.object.position);
    f.object.position.copy(f.start);f.state='collect';f.time=0;f.basket=b;b.types.push(f.type);
    f.slot=b.types.length-1;refreshBasket(b);
    cue(b.types.length===capacity?'full':'collect',b.rec.object);
    return true;
  }
  function sweep(b){
    if(!basketAvailable(b))return;
    for(const f of fruits){
      if(!basketAvailable(b))break;
      if(f.state==='ground'&&distanceXZ(f.object.position,b.rec.object.position)<1.0)collect(f,b);
    }
  }
  // Hook into the existing inventory drop policy without altering queue entries.
  const inventoryZone=inventory.dropZones[0],originalDrop=inventoryZone.onDrop;
  inventoryZone.onDrop=(target,hit)=>{
    const accepted=originalDrop(target,hit);
    if(accepted){const b=baskets.find(b=>b.rec.target===target);if(b)sweep(b);}
    return accepted;
  };
  const zone=(id,object,accepts,onDrop)=>dropZones.push({id,sceneId,object,accepts,onDrop});
  for(const b of baskets){
    const busy=()=>fruits.some(f=>f.state==='collect'&&f.basket===b);
    tapTargets.push({id:'tap-'+b.rec.target.id,sceneId,object:b.rec.object,
      enabled:()=>b.rec.object.visible&&b.types.length>0&&!busy(),
      guideRepeat:()=>b.rec.object.visible&&b.types.length===capacity&&!busy(),
      onTap(){if(!b.rec.object.visible||!b.types.length||busy())return false;b.types.length=0;refreshBasket(b);cue('empty',b.rec.object);return true;}});
    zone('vegetable-harvest-drop-'+b.rec.target.id,b.rec.object,
      t=>b.rec.object.visible&&fruits.some(f=>f.target===t&&f.state==='ground'),
      (t,hit)=>collect(fruits.find(f=>f.target===t),b,hit));
  }
  zone('vegetable-harvest-ground',surface,t=>fruits.some(f=>f.target===t&&f.state==='ground'),(t,hit)=>{
    const f=fruits.find(f=>f.target===t);
    const p=resolveLanding(f,hit.point);
    if(!p)return false;f.object.position.copy(p);f.object.position.y=ground(p.x,p.z)+f.landingHeight;return true;
  });
  function finishBuild(){
    for(const b of baskets){
      for(const [x,y,z] of slots){
        const visuals=new Map();
        for(const [type,prototype] of prototypes){
          const visual=prototype.clone(true);visual.name='Harvest basket '+type;
          b.contents.add(visual);visual.position.set(x,y,z);visual.rotation.set(0,0,type==='carrot'?Math.PI/3:0);
          visual.scale.multiplyScalar((type==='apple'?.85:.68)/b.rec.object.scale.x);visual.visible=false;visuals.set(type,visual);
        }
        b.visuals.push(visuals);
      }
      refreshBasket(b);
    }
  }
  function reset(){
    for(const f of fruits){
      f.state='branch';f.time=0;f.delay=0;f.dragging=false;f.basket=null;
      f.source.visible=true;f.object.visible=false;
    }
    for(const b of baskets){b.types.length=0;refreshBasket(b);}
  }
  function captureState(){
    return {fruits:fruits.map(f=>({id:f.id,state:f.state,time:f.time,delay:f.delay,start:f.start.toArray(),end:f.end.toArray(),
      basket:f.basket?baskets.indexOf(f.basket):-1,slot:f.slot,object:captureTransform(f.object)})),baskets:baskets.map(b=>[...b.types])};
  }
  function restoreState(state){
    reset();if(!state)return;
    for(let i=0;i<baskets.length;i++){const b=baskets[i];b.types=(state.baskets?.[i]??[]).slice(0,capacity);refreshBasket(b);}
    for(const f of fruits){
      const data=state.fruits?.find(d=>d.id===f.id);if(!data)continue;
      f.state=data.state;f.time=data.time;f.delay=data.delay;f.start.fromArray(data.start);f.end.fromArray(data.end);
      f.basket=baskets[data.basket]??null;f.slot=data.slot;restoreTransform(f.object,data.object);
      f.source.visible=f.state==='branch'||f.state==='queued';
    }
    for(const b of baskets)refreshBasket(b);
  }
  return {register,release,finishBuild,tapTargets,dragTargets,dropZones,reset,captureState,restoreState,
    update(dt){
      for(const f of fruits){
        let remaining=dt;
        if(f.state==='queued'){f.time+=remaining;if(f.time<f.delay)continue;remaining=f.time-f.delay;if(!launch(f))continue;}
        if(f.state==='fall'){
          f.time+=remaining;const t=clamp(f.time/.68);
          f.object.position.lerpVectors(f.start,f.end,t);
          f.object.position.y=f.start.y+(f.end.y-f.start.y)*t*t+(f.type==='carrot'?.42*Math.sin(Math.PI*t):0);
          f.object.rotation.z=t*(f.type==='carrot'?Math.PI/2:1.1);
          if(t===1){f.state='ground';f.time=0;}
        }else if(f.state==='collect'){
          f.time+=dt;const t=clamp(f.time/.35);const b=f.basket;
          scratch.set(...slots[f.slot]);b.contents.localToWorld(scratch);
          f.object.position.lerpVectors(f.start,scratch,t);f.object.position.y+=.4*Math.sin(Math.PI*t);
          if(t===1){f.object.visible=false;f.state=f.canRegrow?'regrow':'branch';f.time=0;
            refreshBasket(b);
            f.basket=null;f.onCollected();}
        }else if(f.state==='regrow'){
          f.time+=dt;if(f.time>=1.2){f.state='branch';f.source.visible=true;f.time=0;}
        }
      }
    }};
}

// Six repeatable soil spots, each a small planting activity outside the box
// inventory. Plant -> water -> grow -> harvest -> empty soil.
export function addVegetablePlanting(THREE,{scene,inventory,harvest,beds,ground,mesh,matte,round,box,batchParts,cue=()=>{}}){
  const facet=new THREE.IcosahedronGeometry(1,0);
  const carrot=createCarrotBuilder(THREE,{mesh,facet,matte,batchParts});
  const plots=[],tapTargets=[],dropZones=[];
  const can=inventory.can,canHome=can.position.clone(),canRotation=can.rotation.clone();
  const scratch=new THREE.Vector3(),spout=new THREE.Vector3();
  const droplets=Array.from({length:10},(_,i)=>{
    const d=mesh(round,matte(0x79d4ee),0,0,0,.047,.075,.047,scene);d.name='Garden watering droplet '+i;d.visible=false;return d;
  });
  let watering=null;
  const canTarget={id:'move-vegetable-watering-can',sceneId,object:can,guideGesture:'drag',
    enabled:()=>!watering,guideRepeat:()=>!watering&&plots.some(p=>p.state==='seed')};
  const free=p=>inventory.placement.free(p.root,p.root.position,.45);
  for(const bed of beds){
    const x=bed.x,z=bed.z+bed.depth*.33;
    const root=addGroup(THREE,scene,'Planting spot '+bed.id,x,ground(x,z)+.035,z);
    const soil=mesh(round,matte(0x764b32),0,.015,0,.57,.10,.44,root);soil.name='Planting soil '+bed.id;
    const seed=addGroup(THREE,root,'Garden seedling');
    for(const side of [-1,1])mesh(round,matte(0x79b955),side*.095,.13,0,.12,.047,.075,seed).rotation.z=side*.4;
    mesh(box,matte(0x58983e),0,.073,0,.03,.14,.03,seed);seed.scale.setScalar(1.3);
    const crop=carrot(root,0,-.04,0);crop.name='Planted carrot '+bed.id;
    // The carrot root is mostly below the soil; the foliage marks the ripe crop.
    const p={id:bed.id,root,seed,crop,state:'empty',growth:0};
    const f=harvest.register({id:'planted-'+bed.id,type:'carrot',source:crop,owner:root,landingHeight:.17,
      canRegrow:false,onFailed(){p.state='ripe';pose(p);},onCollected(){p.state='empty';p.growth=0;pose(p);}});
    p.fruit=f;plots.push(p);
    // Soil spots may be covered by a movable prop while empty. Once planted
    // they become solid to preserve a child's newly planted crop.
    inventory.placement.register(root,.45,()=>p.state==='empty'?[]:[root.position]);
    function tap(){
      if(p.state==='empty'&&free(p)){p.state='seed';pose(p);syncGuide();cue('plant',root);return true;}
      if(p.state==='ripe'&&harvest.release(f)){p.state='harvest';pose(p);cue('pull',root);return true;}
      return false;
    }
    tapTargets.push({id:'tap-vegetable-plant-'+bed.id,sceneId,object:root,
      enabled:()=>p.state==='ripe'||p.state==='empty'&&free(p),guideRepeat:()=>p.state==='ripe'||p.state==='empty'&&free(p)&&plots.every(q=>q.state==='empty'),onTap:tap});
    dropZones.push({id:'vegetable-water-'+bed.id,sceneId,object:root,
      accepts:t=>t===canTarget&&p.state==='seed'&&!watering,
      onDrop(){if(p.state!=='seed'||watering)return false;
        watering={plot:p,root:p.root,id:p.id,time:0};p.state='water';pose(p);poseWater();syncGuide();cue('water',p.root);return true;}});
  }
  const waterable=inventory.records.filter(r=>['tomato','corn','pumpkin','cabbage','eggplant','flowers'].includes(r.kind));
  for(const rec of waterable)dropZones.push({id:'vegetable-water-'+rec.target.id,sceneId,object:rec.object,
    accepts:t=>t===canTarget&&!watering&&rec.object.visible&&rec.target.enabled?.()!==false,
    onDrop(){if(watering||!rec.object.visible||rec.target.enabled?.()===false)return false;
      watering={root:rec.object,id:rec.target.id,time:0};poseWater();syncGuide();cue('water',rec.object);return true;}});
  function pose(p){
    p.seed.visible=p.state==='seed'||p.state==='water';
    p.crop.visible=p.state==='growing'||p.state==='ripe'||p.state==='harvest'&&(p.fruit.state==='queued'||p.fruit.state==='branch');
    p.crop.scale.setScalar((p.state==='growing'?.16+.84*clamp(p.growth/2):1)*1.9);
  }
  function poseWater(){
    if(!watering){can.position.copy(canHome);can.rotation.copy(canRotation);for(const d of droplets)d.visible=false;return;}
    const {root,time}=watering;
    can.position.set(root.position.x-.72,root.position.y+.65,root.position.z+.12);
    can.rotation.set(0,0,-.52);can.updateWorldMatrix(true,false);
    spout.set(.62,.56,0);can.localToWorld(spout);
    for(let i=0;i<droplets.length;i++){
      const d=droplets[i],k=(time*2.4+i/droplets.length)%1;
      scratch.copy(root.position);scratch.y+=.10;
      d.position.lerpVectors(spout,scratch,k);d.position.y-=.18*k*(1-k);d.visible=true;
    }
  }
  function syncGuide(){canTarget.guideDestination=watering?undefined:plots.find(p=>p.state==='seed')?.root;}
  function reset(){
    watering=null;for(const p of plots){p.state='empty';p.growth=0;pose(p);}poseWater();syncGuide();
  }
  reset();
  return {tapTargets,dragTargets:[canTarget],dropZones,reset,
    update(dt){
      let justWatered=null,remaining=dt;
      if(watering){
        watering.time+=dt;
        if(watering.time>=1.25){if(watering.plot){watering.plot.state='growing';watering.plot.growth=0;justWatered=watering.plot;remaining=watering.time-1.25;pose(watering.plot);}watering=null;}
        poseWater();
      }
      for(const p of plots)if(p.state==='growing'){
        p.growth=Math.min(2,p.growth+(p===justWatered?remaining:dt));if(p.growth===2){p.state='ripe';cue('ripe',p.root);}pose(p);
      }
      syncGuide();
    },
    captureState(){return {plots:plots.map(p=>({id:p.id,state:p.state,growth:p.growth})),watering:watering?{id:watering.id,time:watering.time}:null};},
    restoreState(state){
      reset();if(!state)return;
      for(const p of plots){const d=state.plots?.find(d=>d.id===p.id);if(d){p.state=d.state;p.growth=d.growth;pose(p);}}
      const p=plots.find(p=>p.id===state.watering?.id),rec=waterable.find(r=>r.target.id===state.watering?.id);
      if(p)watering={plot:p,root:p.root,id:p.id,time:state.watering.time};else if(rec)watering={root:rec.object,id:rec.target.id,time:state.watering.time};poseWater();syncGuide();
    }};
}
