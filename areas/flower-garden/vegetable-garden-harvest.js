import {addGroup} from '../../core/geometry.js';
import {captureTransform,restoreTransform} from '../../core/scene-state.js';
import {distanceXZ} from '../../core/object-attraction.js';
import {cartRoadX,cartRoadHeading,cartDockZ,gardenSideLimit,gardenRightLimit} from './vegetable-garden-inventory.js';
import {createCarrotBuilder} from './rabbit-hill-carrots.js';

const sceneId='vegetable-garden',capacity=3,clamp=x=>Math.max(0,Math.min(1,x));
export const GROWTH_SECONDS=8;
const slots=[[0,0,-.52],[0,0,0],[0,0,.52]];

// One bounded pool of independent world-space produce; moving a crop never
// moves its fallen fruit. Cart displays are separate, reusable visual slots.
export function createVegetableHarvest(THREE,{scene,inventory,ground,template,surface,cue=()=>{}}){
  const fruits=[],tapTargets=[],dragTargets=[],dropZones=[],prototypes=new Map();
  const scratch=new THREE.Vector3(),world=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();
  const cart=inventory.cart, cargo={object:cart,contents:cart.getObjectByName('Harvest contents'),types:[],visuals:[]};
  let travel=0,departing=false,fullDelay=0;
  const wheels=[];cart.traverse(o=>{if(o.name==='Cart wheel')wheels.push(o);});
  const dock=()=>{cart.position.set(cartRoadX(cartDockZ),ground(cartRoadX(cartDockZ),cartDockZ),cartDockZ);cart.rotation.y=cartRoadHeading(cartDockZ);};
  dock();
  const busy=()=>fruits.some(f=>f.state==='collect');
  const availableCart=()=>!departing&&cargo.types.length<capacity?cargo:null;
  function refreshCargo(){
    cargo.contents.visible=cargo.types.length>0;
    for(let i=0;i<cargo.visuals.length;i++)for(const [type,visual] of cargo.visuals[i])visual.visible=cargo.types[i]===type&&!fruits.some(f=>f.state==='collect'&&f.slot===i);
  }
  function dispatch(){
    if(departing||busy())return false;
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
    if(was<frontTime&&travel>=frontTime){cargo.types.length=0;refreshCargo();cue('empty',cart);}
    if(travel>=tripTime){departing=false;travel=0;fullDelay=0;for(const w of wheels)w.rotation.x=0;}
    poseCart();
  }
  function register({id,type,source,owner,landingAngle=0,landingOnPlot=false,onCollected=()=>{},onFailed=()=>{},canRegrow=true}){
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
    const cargoScale=Math.min(1,.47*cart.scale.x/Math.max(size.x,size.y,size.z));
    if(!prototypes.has(type))prototypes.set(type,{object,landingAngle,cargoScale,landingHeight});
    const f={id,type,source,owner,object,landingHeight,landingAngle,landingOnPlot,radius,fullScale,sourceScale,cargoScale,onCollected,onFailed,canRegrow,
      state:'branch',time:0,delay:0,growth:0,duration:GROWTH_SECONDS+(fruits.length%5)*.65,start:new THREE.Vector3(),end:new THREE.Vector3(),dragging:false};
    const target={id:'move-vegetable-harvest-'+id,sceneId,object,guideGesture:'drag',
      enabled:()=>f.state==='ground',
      onDragState(active){f.dragging=active;},
      guideRepeat:()=>f.state==='ground'&&!!availableCart(),
      get guideDestination(){return f.state==='ground'?availableCart()?.object:undefined;}};
    f.target=target;fruits.push(f);dragTargets.push(target);if(canRegrow)source.scale.copy(sourceScale).multiplyScalar(.14);
    return f;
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
      p.z=Math.min(p.z,3.2-margin*.35);
      template.constrainPosition(p,margin);
      p.x=Math.max(-gardenSideLimit(template,p.z,margin),Math.min(gardenRightLimit(template,p.z,margin),p.x));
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
    f.source.visible=false;f.object.visible=true;f.state='fall';f.time=0;if(f.canRegrow)cue('ripe',f.owner);return true;
  }
  function collect(f,b,hit){
    if(!f||f.state!=='ground'||!availableCart())return false;
    if(hit?.point)f.start.copy(hit.point);else f.start.copy(f.object.position);
    f.object.position.copy(f.start);f.state='collect';f.time=0;b.types.push(f.type);
    f.slot=b.types.length-1;refreshCargo();
    cue('collect',b.object);
    return true;
  }
  const zone=(id,object,accepts,onDrop)=>dropZones.push({id,sceneId,object,accepts,onDrop});
  tapTargets.push({id:'tap-vegetable-cart',sceneId,object:cart,
    enabled:()=>!departing&&!busy(),guideRepeat:()=>!departing&&!busy()&&cargo.types.length>0,onTap:dispatch});
  zone('vegetable-harvest-drop-vegetable-cart',cart,
    t=>!!availableCart()&&fruits.some(f=>f.target===t&&f.state==='ground'),
    (t,hit)=>collect(fruits.find(f=>f.target===t),cargo,hit));
  zone('vegetable-harvest-ground',surface,t=>fruits.some(f=>f.target===t&&f.state==='ground'),(t,hit)=>{
    const f=fruits.find(f=>f.target===t);
    const p=resolveLanding(f,hit.point);
    if(!p)return false;f.object.position.copy(p);f.object.position.y=ground(p.x,p.z)+f.landingHeight;return true;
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
    for(const f of fruits){
      f.state='branch';f.time=0;f.delay=0;f.dragging=false;
      f.growth=0;f.source.visible=true;f.object.visible=false;f.object.scale.copy(f.fullScale);if(f.canRegrow)f.source.scale.copy(f.sourceScale).multiplyScalar(.14);
    }
    cargo.types.length=0;refreshCargo();departing=false;travel=0;fullDelay=0;for(const w of wheels)w.rotation.x=0;dock();
  }
  function captureState(){
    return {fruits:fruits.map(f=>({id:f.id,state:f.state,time:f.time,delay:f.delay,start:f.start.toArray(),end:f.end.toArray(),
      growth:f.growth,slot:f.slot,object:captureTransform(f.object)})),cart:{types:[...cargo.types],departing,travel,fullDelay}};
  }
  function restoreState(state){
    reset();if(!state)return;
    cargo.types=(state.cart?.types??[]).slice(0,capacity);departing=!!state.cart?.departing;travel=state.cart?.travel??0;fullDelay=state.cart?.fullDelay??0;poseCart();
    for(const f of fruits){
      const data=state.fruits?.find(d=>d.id===f.id);if(!data)continue;
      f.state=data.state;f.time=data.time;f.delay=data.delay;f.start.fromArray(data.start);f.end.fromArray(data.end);
      f.growth=data.growth??0;f.slot=data.slot;restoreTransform(f.object,data.object);
      f.source.visible=f.state==='branch'||f.state==='queued';if(f.canRegrow)f.source.scale.copy(f.sourceScale).multiplyScalar(.14+.86*clamp(f.growth/f.duration));
    }
    refreshCargo();
  }
  return {register,release,finishBuild,tapTargets,dragTargets,dropZones,reset,captureState,restoreState,
    update(dt){
      for(const f of fruits){
        if(f.canRegrow&&f.state==='branch'&&f.owner.visible){
          f.growth=Math.min(f.duration,f.growth+dt);
          f.source.scale.copy(f.sourceScale).multiplyScalar(.14+.86*clamp(f.growth/f.duration));
          if(f.growth===f.duration)release(f);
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
          if(t===1){f.object.visible=false;f.state='branch';f.time=0;f.growth=0;if(f.canRegrow){f.source.scale.copy(f.sourceScale).multiplyScalar(.14);f.source.visible=true;}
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
  const plots=[],tapTargets=[],dropZones=[];
  const can=inventory.can,canHome=can.position.clone(),canRotation=can.rotation.clone();
  const scratch=new THREE.Vector3(),spout=new THREE.Vector3();
  const droplets=Array.from({length:10},(_,i)=>{
    const d=mesh(round,matte(0x79d4ee),0,0,0,.047,.075,.047,scene);d.name='Garden watering droplet '+i;d.visible=false;return d;
  });
  let watering=null;
  const canTarget={id:'move-vegetable-watering-can',sceneId,object:can,guideGesture:'drag',
    enabled:()=>!watering,guideRepeat:()=>!watering&&plots.some(p=>p.state==='seed')};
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
      canRegrow:false,landingOnPlot:true,onFailed(){p.state='ripe';pose(p);},onCollected(){p.state='empty';p.growth=0;pose(p);}});
    p.fruit=f;plots.push(p);
    // The bed is a normal queue object, and only a placed, visible bed can
    // be planted or watered. Moving a growing bed moves its crop with it.
    rec.target.enabled=()=>watering?.plot!==p&&p.state!=='harvest';
    function tap(){
      if(!root.visible||watering?.plot===p)return false;
      if(p.state==='empty'){p.state='seed';pose(p);syncGuide();cue('plant',root);return true;}
      return false;
    }
    tapTargets.push({id:'tap-vegetable-plant-'+id,sceneId,object:root,pickObject:root.getObjectByName('Planting soil'),
      enabled:()=>root.visible&&p.state==='empty',guideRepeat:()=>root.visible&&(p.state==='empty'&&plots.every(q=>!q.root.visible||q.state==='empty')),onTap:tap});
    dropZones.push({id:'vegetable-water-'+id,sceneId,object:root,
      accepts:t=>t===canTarget&&root.visible&&p.state==='seed'&&!watering,
      onDrop(){if(!root.visible||p.state!=='seed'||watering)return false;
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
    const k=p.state==='growing'?.16+.84*clamp(p.growth/GROWTH_SECONDS):1;
    p.crop.scale.setScalar(k*p.fullScale);p.crop.position.y=.29+(p.baseY-.29)*k;
  }
  function poseWater(){
    if(!watering){can.position.copy(canHome);can.rotation.copy(canRotation);for(const d of droplets)d.visible=false;return;}
    const {root,time}=watering;
    can.position.set(root.position.x-1.04,root.position.y+.95,root.position.z+.12);
    can.rotation.set(0,0,-.52);can.updateWorldMatrix(true,false);
    spout.set(.62,.56,0);can.localToWorld(spout);
    for(let i=0;i<droplets.length;i++){
      const d=droplets[i],k=(time*2.4+i/droplets.length)%1;
      scratch.copy(root.position);scratch.y+=.28;
      d.position.lerpVectors(spout,scratch,k);d.position.y-=.18*k*(1-k);d.visible=true;
    }
  }
  function syncGuide(){canTarget.guideDestination=watering?undefined:plots.find(p=>p.state==='seed')?.root.getObjectByName('Planting soil');}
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
        p.growth=Math.min(GROWTH_SECONDS,p.growth+(p===justWatered?remaining:dt));if(p.growth===GROWTH_SECONDS){p.state='ripe';cue('ripe',p.root);}pose(p);
      }
      for(const p of plots)if(p.state==='ripe'&&harvest.release(p.fruit)){p.state='harvest';pose(p);cue('pull',p.root);}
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
