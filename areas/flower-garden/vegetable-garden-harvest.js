import {addGroup} from '../../core/geometry.js';
import {captureTransform,restoreTransform} from '../../core/scene-state.js';
import {distanceXZ} from '../../core/object-attraction.js';
import {cartRoadX,cartRoadHeading,cartDockZ,gardenFrontLimitAt,gardenLeftLimit,gardenRightLimit} from './vegetable-garden-inventory.js';
import {createCarrotBuilder} from './rabbit-hill-carrots.js';

const sceneId='vegetable-garden',capacity=3,clamp=x=>Math.max(0,Math.min(1,x));
export const GROWTH_SECONDS=8/.3;
const slots=[[0,0,-.68],[0,0,0],[0,0,.68]];

// One bounded pool of independent world-space produce; moving a crop never
// moves its fallen fruit. Cart displays are separate, reusable visual slots.
export function createVegetableHarvest(THREE,{scene,inventory,ground,template,surface,cue=()=>{}}){
  const fruits=[],tapTargets=[],dragTargets=[],dropZones=[],prototypes=new Map(),movingOwners=new Set();
  const scratch=new THREE.Vector3(),world=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();
  const cart=inventory.cart, cargo={object:cart,contents:cart.getObjectByName('Harvest contents'),types:[],visuals:[]};
  let travel=0,departing=false,fullDelay=0;
  const orderTypes=['carrot','watermelon','peanut','apple','tomato','corn','pumpkin','eggplant','orange','durian','banana'];
  let orderRound=0,orders=orderTypes.slice(0,3);
  function fulfill(){
    for(const type of cargo.types){const i=orders.indexOf(type);if(i>=0)orders[i]=null;}

  }

  const wheels=[];cart.traverse(o=>{if(o.name==='Cart wheel')wheels.push(o);});
  const dock=()=>{cart.position.set(cartRoadX(cartDockZ),ground(cartRoadX(cartDockZ),cartDockZ),cartDockZ);cart.rotation.y=cartRoadHeading(cartDockZ);};
  dock();
  const busy=()=>fruits.some(f=>f.state==='collect');
  const availableCart=()=>cart.visible&&!departing&&cargo.types.length<capacity?cargo:null;
  function refreshCargo(){
    cargo.contents.visible=cargo.types.length>0;
    for(let i=0;i<cargo.visuals.length;i++)for(const [type,visual] of cargo.visuals[i])visual.visible=cargo.types[i]===type&&!fruits.some(f=>f.state==='collect'&&f.slot===i);
  }
  function dispatch(){
    if(!cart.visible||departing||busy())return false;
    departing=true;travel=0;fullDelay=0;cue('cart',cart);return true;
  }
  // Continuous forward travel down the right-hand road. Reset to its far
  // end only once the cart has fully passed behind the camera.
  const frontZ=15,backZ=-36,speed=5,frontTime=(frontZ-cartDockZ)/speed,tripTime=frontTime+(cartDockZ-backZ)/speed;
  function poseCart(){
    if(!departing){dock();return;}
    const z=travel<frontTime?cartDockZ+travel*speed:backZ+(travel-frontTime)*speed;
    const x=cartRoadX(z);
    cart.position.set(x,ground(x,z),z);cart.rotation.y=cartRoadHeading(z);
    for(const w of wheels)w.rotation.x=travel*speed*Math.hypot(1,.83)/(.32*cart.scale.x);
  }
  function updateCart(dt){
    if(!departing){
      if(cargo.types.length===capacity&&!busy()){fullDelay+=dt;if(fullDelay>=.65)dispatch();}
      return;
    }
    const was=travel;travel+=dt;
    if(was<frontTime&&travel>=frontTime){const delivered=cargo.types.length>0;fulfill();cargo.types.length=0;refreshCargo();if(delivered)cue('empty');}
    if(travel>=tripTime){
    if(orders.every(type=>type===null)){orderRound++;orders=Array.from({length:3},(_,i)=>orderTypes[(orderRound*3+i)%orderTypes.length]);}
      departing=false;travel=0;fullDelay=0;for(const w of wheels)w.rotation.x=0;}
    poseCart();
    if(departing&&Math.floor(was/.95)<Math.floor(travel/.95)&&cart.position.z>-15&&cart.position.z<9)cue('rolling',cart);
  }
  function register({id,type,source,owner,landingAngle=0,landingOnPlot=false,onCollected=()=>{},onFailed=()=>{},canRegrow=true,manualRelease=false,ready=()=>false,onDetach=()=>{}}){
    source.updateWorldMatrix(true,true);source.matrixWorld.decompose(world,q,s);
    const object=source.clone(true);object.name='Falling '+source.name;
    scene.add(object);object.position.copy(world);object.quaternion.copy(q);object.scale.copy(s);object.visible=false;
    // Measure the final resting pose once. Giant produce must not intersect
    // terrain, other fruits, or neighboring props when it lands.
    const fullScale=s.clone(),sourceScale=source.scale.clone();
    object.position.set(0,0,0);object.rotation.set(0,0,landingAngle);object.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(object);
    const radius=Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x),Math.abs(bounds.min.z),Math.abs(bounds.max.z));
    const landingHeight=-bounds.min.y+.045;
    const size=bounds.getSize(new THREE.Vector3());
    const cargoScale=Math.min(1,.64*cart.scale.x/Math.max(size.x,size.y,size.z));
    if(!prototypes.has(type))prototypes.set(type,{object,landingAngle,cargoScale,landingHeight});
    const f={id,type,source,owner,object,landingHeight,landingAngle,landingOnPlot,radius,fullScale,sourceScale,cargoScale,onCollected,onFailed,canRegrow,manualRelease,
      state:'branch',time:0,delay:0,growth:0,watered:false,duration:GROWTH_SECONDS+(fruits.length%5)*.65/.3,start:new THREE.Vector3(),end:new THREE.Vector3(),dragging:false};
    const attached=()=>f.state==='branch'&&owner.visible&&source.visible&&(canRegrow?f.watered&&f.growth>=f.duration:ready());
    f.attached=attached;f.onDetach=onDetach;
    const target={id:'move-vegetable-harvest-'+id,sceneId,get object(){return attached()&&!f.dragging?source:object;},guideGesture:'drag',
      enabled:()=>f.state==='ground'||attached()||f.dragging,
      onDragStart(){if(attached()){source.updateWorldMatrix(true,true);source.matrixWorld.decompose(object.position,object.quaternion,object.scale);object.visible=true;source.visible=false;f.dragging=true;}},
      onDragState(active){f.dragging=active;if(!active&&f.state==='branch'){source.visible=true;object.visible=false;}},
      guideRepeat:()=> (f.state==='ground'||attached())&&!!availableCart(),
      get guideDestination(){return f.state==='ground'||attached()?availableCart()?.object:undefined;}};
    f.target=target;fruits.push(f);dragTargets.push(target);if(canRegrow){source.scale.copy(sourceScale).multiplyScalar(.14);source.visible=false;}
    return f;
  }
  const ownerMovable=f=>f.state==='branch'&&(!f.watered||f.growth<f.duration);
  function setOwnerDragging(owner,active){if(active)movingOwners.add(owner);else movingOwners.delete(owner);}
  function needsWater(owner){return fruits.some(f=>f.owner===owner&&f.canRegrow&&f.state==='branch'&&!f.watered&&owner.visible);}
  function water(owner){
    const f=fruits.find(f=>f.owner===owner&&f.canRegrow&&f.state==='branch'&&!f.watered&&owner.visible);
    if(!f)return false;f.watered=true;f.growth=0;f.source.visible=true;f.source.scale.copy(f.sourceScale).multiplyScalar(.14);return true;
  }
  function release(f,delay=0){
    if(f.state!=='branch'||!f.source.visible||!f.owner.visible)return false;
    f.state='queued';f.delay=delay;f.time=0;return true;
  }
  function resolveLanding(f,point){
    // Fruit is not a solid obstacle to dragging other props.
    // Find a separate landing spot without stacking fruit on top of each other.
    const margin=f.radius+.12,p=new THREE.Vector3(),base=template.constrainPosition(point.clone(),margin);
    const fits=()=>inventory.placement.free(f.object,p,f.radius)&&fruits.every(other=>other===f||
      !['ground','fall'].includes(other.state)||distanceXZ(p,other.state==='fall'?other.end:other.object.position)>=f.radius+other.radius+.10);
    for(let ring=0;ring<=25;ring++)for(let k=0;k<(ring?20:1);k++){
      const a=k*Math.PI/10;
      p.set(base.x+Math.cos(a)*ring*.34,0,base.z+Math.sin(a)*ring*.34);
      p.z=Math.max(-14+margin,Math.min(p.z,gardenFrontLimitAt(p.x)));
      const x=p.x,z=p.z;template.constrainPosition(p,margin);p.x=x;p.z=z;
      p.x=Math.max(-gardenLeftLimit(template,p.z,margin),Math.min(gardenRightLimit(template,p.z,margin),p.x));
      p.z=Math.min(p.z,gardenFrontLimitAt(p.x));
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
    const reach=(f.type==='apple'?1.8:1.1)+f.radius;
    scratch.set(center.x+Math.sin(angle)*reach+(i%3-1)*.3,0,center.z+Math.cos(angle)*reach);
    // A harvested giant root/pod rests atop its own soil, avoiding an
    // unnecessary hunt for free ground in a crowded playset.
    const candidate=f.landingOnPlot?f.owner.position:resolveLanding(f,scratch);
    if(!candidate){f.state='queued';f.time=0;f.delay=.75;return false;}
    f.end.copy(candidate);
    f.end.y=ground(f.end.x,f.end.z)+f.landingHeight+(f.landingOnPlot?.29:0);
    f.source.visible=false;f.object.visible=true;f.state='fall';f.time=0;if(f.canRegrow&&!f.manualRelease)cue('ripe',f.owner);return true;
  }
  function detach(f){
    if(f.state!=='branch'||(!f.attached()&&!f.dragging))return;
    if(!f.dragging){f.source.updateWorldMatrix(true,true);f.source.matrixWorld.decompose(f.object.position,f.object.quaternion,f.object.scale);}
    f.source.visible=false;f.object.visible=true;f.state='ground';f.onDetach();cue('pull',f.owner);
  }
  function collect(f,b,hit){
    if(!f||!(f.state==='ground'||f.attached()||f.dragging)||!availableCart())return false;
    detach(f);
    if(hit?.point)f.start.copy(hit.point);else f.start.copy(f.object.position);
    f.object.position.copy(f.start);f.state='collect';f.time=0;b.types.push(f.type);
    f.slot=b.types.length-1;refreshCargo();
    cue('collect',b.object);
    return true;
  }
  const zone=(id,object,accepts,onDrop)=>dropZones.push({id,sceneId,object,accepts,onDrop});
  tapTargets.push({id:'tap-vegetable-cart',sceneId,object:cart,
    enabled:()=>cart.visible&&!departing&&!busy(),guideRepeat:()=>cart.visible&&!departing&&!busy()&&cargo.types.length>0,onTap:dispatch});
  zone('vegetable-harvest-drop-vegetable-cart',cart,
    t=>!!availableCart()&&fruits.some(f=>f.target===t&&(f.state==='ground'||f.attached()||f.dragging)),
    (t,hit)=>collect(fruits.find(f=>f.target===t),cargo,hit));
  zone('vegetable-harvest-ground',surface,t=>fruits.some(f=>f.target===t&&(f.state==='ground'||f.attached()||f.dragging)),(t,hit)=>{
    const f=fruits.find(f=>f.target===t);
    const p=resolveLanding(f,hit.point);
    if(!p)return false;detach(f);f.object.position.copy(p);f.object.rotation.set(0,0,f.landingAngle);f.object.position.y=ground(p.x,p.z)+f.landingHeight;return true;
  });
  function finishBuild(){
    for(const b of [cargo]){
      for(const [x,y,z] of slots){
        const visuals=new Map();
        for(const [type,prototype] of prototypes){
          const visual=prototype.object.clone(true);visual.name='Cart cargo '+type;
          b.contents.add(visual);visual.position.set(x,y+prototype.landingHeight*prototype.cargoScale/b.object.scale.x,z);visual.rotation.set(0,0,prototype.landingAngle);
          visual.scale.multiplyScalar(prototype.cargoScale/b.object.scale.x);visual.visible=false;visuals.set(type,visual);
        }
        b.visuals.push(visuals);
      }
      refreshCargo();
    }
  }
  function reset(){
    movingOwners.clear();
    for(const f of fruits){
      f.state='branch';f.time=0;f.delay=0;f.dragging=false;
      f.growth=0;f.watered=false;f.source.visible=!f.canRegrow;f.object.visible=false;f.object.scale.copy(f.fullScale);if(f.canRegrow)f.source.scale.copy(f.sourceScale).multiplyScalar(.14);
    }
    orderRound=0;orders=orderTypes.slice(0,3);cargo.types.length=0;refreshCargo();departing=false;travel=0;fullDelay=0;for(const w of wheels)w.rotation.x=0;dock();
  }
  function captureState(){
    return {fruits:fruits.map(f=>({id:f.id,state:f.state,time:f.time,delay:f.delay,start:f.start.toArray(),end:f.end.toArray(),
      growth:f.growth,watered:f.watered,slot:f.slot,object:captureTransform(f.object)})),cart:{types:[...cargo.types],departing,travel,fullDelay},orderRound,orders:[...orders]};
  }
  function restoreState(state){
    reset();if(!state)return;
    orderRound=state.orderRound??0;orders=state.orders?.slice()??orderTypes.slice(0,3);cargo.types=(state.cart?.types??[]).slice(0,capacity);departing=!!state.cart?.departing;travel=state.cart?.travel??0;fullDelay=state.cart?.fullDelay??0;poseCart();
    for(const f of fruits){
      const data=state.fruits?.find(d=>d.id===f.id);if(!data)continue;
      f.state=data.state;f.time=data.time;f.delay=data.delay;f.start.fromArray(data.start);f.end.fromArray(data.end);
      f.growth=data.growth??0;f.watered=!!data.watered;f.slot=data.slot;restoreTransform(f.object,data.object);
      f.source.visible=(f.state==='branch'||f.state==='queued')&&(!f.canRegrow||f.watered);if(f.canRegrow)f.source.scale.copy(f.sourceScale).multiplyScalar(.14+.86*clamp(f.growth/f.duration));
    }
    refreshCargo();
  }
  function previewRipe(id){
    const f=fruits.find(f=>f.id===id&&f.canRegrow&&f.owner.visible&&f.state==='branch');
    if(!f)return false;
    f.watered=true;f.growth=f.duration;f.source.visible=true;f.source.scale.copy(f.sourceScale);
    return true;
  }
  function previewCollect(id){return collect(fruits.find(f=>f.id===id),cargo);}
  return {previewRipe,previewCollect,getOrders:()=>orders,register,release,ownerMovable,setOwnerDragging,needsWater,water,finishBuild,tapTargets,dragTargets,dropZones,reset,captureState,restoreState,
    update(dt){
      for(const f of fruits){
        if(f.canRegrow&&f.watered&&f.state==='branch'&&f.owner.visible&&!movingOwners.has(f.owner)){
          const was=f.growth;f.growth=Math.min(f.duration,f.growth+dt);
          f.source.scale.copy(f.sourceScale).multiplyScalar(.14+.86*clamp(f.growth/f.duration));
          if(was<f.duration&&f.growth===f.duration){if(f.manualRelease)cue('ripe',f.owner);else release(f);}
        }
        let remaining=dt;
        if(f.state==='queued'){f.time+=remaining;if(f.time<f.delay)continue;remaining=f.time-f.delay;if(!launch(f))continue;}
        if(f.state==='fall'){
          f.time+=remaining;const t=clamp(f.time/.68);
          f.object.position.lerpVectors(f.start,f.end,t);
          f.object.position.y=f.start.y+(f.end.y-f.start.y)*t*t+(f.type==='carrot'?.42*Math.sin(Math.PI*t):0);
          f.object.rotation.set(0,0,t*f.landingAngle);
          if(t===1){f.state='ground';f.time=0;}
        }else if(f.state==='collect'){
          f.time+=dt;const t=clamp(f.time/.35);const b=cargo;
          scratch.set(...slots[f.slot]);scratch.y+=f.landingHeight*f.cargoScale/b.object.scale.x;b.contents.localToWorld(scratch);
          f.object.position.lerpVectors(f.start,scratch,t);f.object.position.y+=.4*Math.sin(Math.PI*t);
          f.object.scale.copy(f.fullScale).multiplyScalar(1+(f.cargoScale-1)*t);
          if(t===1){f.object.visible=false;f.state='branch';f.time=0;f.growth=0;f.watered=false;if(f.canRegrow){f.source.scale.copy(f.sourceScale).multiplyScalar(.14);f.source.visible=false;}
            refreshCargo();
            cue('full',b.object);f.onCollected();}
        }
      }
      updateCart(dt);
    }};
}

// Three movable, individually planted plots from the box. A single oversized
// crop grows visibly over the soil, then can be collected and replanted.
export function addVegetablePlanting(THREE,{scene,inventory,harvest,ground,mesh,matte,round,box,batchParts,cue=()=>{}}){
  const facet=new THREE.IcosahedronGeometry(1,0);
  const carrot=createCarrotBuilder(THREE,{mesh,facet,matte,batchParts});
  const plots=[];
  for(const rec of inventory.records.filter(r=>r.kind==='plot')){
    const root=rec.object,id=rec.target.id.replace('vegetable-plot-','');
    const seed=addGroup(THREE,root,'Garden seedling',0,.29,0);
    for(const side of [-1,1])mesh(round,matte(0x79b955),side*.17,.23,0,.22,.09,.12,seed).rotation.z=side*.4;
    mesh(box,matte(0x58983e),0,.13,0,.045,.25,.045,seed);
    let crop,landingAngle=0;
    if(id==='carrot'){
      crop=carrot(root,0,1.05,0);crop.scale.setScalar(4.5);landingAngle=Math.PI/2;
    }else if(id==='watermelon'){
      crop=addGroup(THREE,root,'Watermelon',0,.96,0);
      // Faceted green melon with dark curved stripes following its surface.
      const sphere=new THREE.SphereGeometry(1,20,12);
      const colors=[];
      const v=sphere.attributes.position;
      const light=new THREE.Color(0x79b84b),dark=new THREE.Color(0x286843);
      for(let k=0;k<v.count;k++){
        const a=Math.atan2(v.getZ(k),v.getX(k))+.24*Math.sin(v.getY(k)*5);
        const c=Math.cos(a*7)>.3?dark:light;colors.push(c.r,c.g,c.b);
      }
      sphere.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      mesh(sphere,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}),0,0,0,.87,.68,.72,crop);
      const stem=mesh(box,matte(0x5d8137),0,.72,0,.13,.17,.13,crop);stem.rotation.z=.3;
      mesh(round,matte(0x408847),.18,.74,0,.22,.065,.12,crop).rotation.z=.25;
    }else{
      crop=addGroup(THREE,root,'Peanut',0,1.07,0);
      // Two joined lobes create one unmistakable peanut pod (not separate nuts).
      for(const [y,w,h] of [[-.40,.40,.51],[.40,.38,.49],[0,.31,.42]]){
        mesh(round,matte(0xd5a365),0,y,0,w,h,.37,crop);
      }
      for(let row=-3;row<=3;row++)for(let side=0;side<8;side++){
        const a=side*Math.PI/4,r=.32+.04*Math.abs(row)/3;
        mesh(round,matte(0xb2814d),Math.cos(a)*r,row*.19,Math.sin(a)*r,.035,.052,.035,crop);
      }
      landingAngle=Math.PI/2;
    }
    crop.name='Planted '+id;batchParts(crop);
    const fullScale=crop.scale.x,p={id,root,seed,crop,fullScale,baseY:crop.position.y,state:'empty',growth:0};
    const f=harvest.register({id:'planted-'+id,type:id,source:crop,owner:root,landingAngle,
      canRegrow:false,landingOnPlot:true,ready:()=>p.state==='ripe',onDetach(){p.state='harvest';},onFailed(){p.state='ripe';pose(p);},onCollected(){p.state='empty';p.growth=0;pose(p);}});
    p.fruit=f;plots.push(p);
    harvest.tapTargets.push({id:'tap-'+rec.target.id,sceneId,object:root,
      enabled:()=>root.visible&&p.state==='ripe',
      onTap:()=>{
        if(!root.visible||p.state!=='ripe'||!harvest.release(f))return false;
        p.state='harvest';pose(p);cue('pull',p.root);return true;
      }});
    // Keep ripe produce with its plot until collected; otherwise the plot can be moved.
    rec.target.enabled=()=>p.state==='empty'||p.state==='growing';
    rec.target.onDragState=active=>{p.dragging=active;};
  }
  function needsWater(root){return plots.some(p=>p.root===root&&root.visible&&p.state==='empty');}
  function water(root){
    const p=plots.find(p=>p.root===root&&p.state==='empty'&&root.visible);
    if(!p)return false;p.state='growing';p.growth=0;pose(p);return true;
  }
  function pose(p){
    p.seed.visible=p.state==='empty';
    p.crop.visible=p.state==='growing'||p.state==='ripe'||p.state==='harvest'&&(p.fruit.state==='queued'||p.fruit.state==='branch');
    const k=p.state==='growing'?.16+.84*clamp(p.growth/GROWTH_SECONDS):1;
    p.crop.scale.setScalar(k*p.fullScale);p.crop.position.y=.29+(p.baseY-.29)*k;
  }
  function reset(){for(const p of plots){p.state='empty';p.growth=0;p.dragging=false;pose(p);}}
  reset();
  return {needsWater,water,reset,
    update(dt){
      for(const p of plots)if(p.state==='growing'&&p.root.visible&&!p.dragging){
        p.growth=Math.min(GROWTH_SECONDS,p.growth+dt);
        if(p.growth===GROWTH_SECONDS){p.state='ripe';cue('ripe',p.root);}pose(p);
      }
    },
    captureState(){return {plots:plots.map(p=>({id:p.id,state:p.state,growth:p.growth}))};},
    restoreState(state){
      reset();if(!state)return;
      for(const p of plots){const d=state.plots?.find(d=>d.id===p.id);if(d){p.state=d.state;p.growth=d.growth;pose(p);}}
    }};
}
