import { createCinematicEngine } from '../../core/cinematic.js';
import { createVehicleDriving, canPlaceVehicle } from '../../core/vehicle-driving.js';
import { rectangleBounds } from '../../core/geometry.js';
import { floorHeight, overlaps } from '../../core/movement.js';
import { EYE_HEIGHT } from '../../core/player.js';
import { createEmergencyModels } from './emergency-models.js';
import { createFireCheckpoint } from './emergency-effects.js';
import { createServicePerson } from './emergency-people.js';
import { worldPoint } from './layout.js';
import { curb } from './streets.js';

export const courierParking = { x: 70.5, z: -29.2, drivewayZ: -26, width: 3.2 };
export const courierDestinations = [
  { x:-73,z:-16, nx:-73,nz:-13.1,yaw:Math.PI/2 },
  { x:0,z:24, nx:0,nz:21.1,yaw:Math.PI/2 },
  { x:94,z:49, nx:91.1,nz:49,yaw:0 },
  { x:-94,z:48, nx:-91.1,nz:48,yaw:0 },
  { x:15,z:90, nx:15,nz:87.1,yaw:Math.PI/2 },
];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const turn=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const clamp=t=>Math.max(0,Math.min(1,t));
const dimensions={width:.88,depth:2.2,eyeHeight:1.48,groundRelative:true,seatZ:.02,boardX:.95,boardZ:0,trackOffset:.2,pitch:-.18};

function motorcycle(THREE,scene,kit,obstacles,playerRadius,x,z,color,moving,index){
  const ground=new THREE.Group();ground.name=moving?'Sunset Mart delivery motorcycle':'Sunset Mart parked courier motorcycle '+index;scene.add(ground);
  const {part,batchParts}=kit, dark=0x303b43,steel=0x9aa9ad;
  const box=(p,c,u,y,v,w,h,d)=>part(p,'box',c,u,y,v,w,h,d);
  const wheels=[];
  for(const v of [-.72,.73]){
    const pivot=new THREE.Group();pivot.position.set(0,.31,v);ground.add(pivot);
    const wheel=new THREE.Group();pivot.add(wheel);
    part(wheel,'wheel',dark,0,0,0,.17,.62,.62);
    part(wheel,'wheel',steel,0,0,0,.19,.39,.39);
    box(wheel,dark,0,0,0,.20,.055,.34);
    box(wheel,dark,0,0,0,.20,.34,.055);
    wheels.push({pivot,wheel,front:v>0});
  }
  box(ground,dark,0,.39,0,.38,.22,1.23);
  box(ground,color,0,.61,.23,.48,.36,.65);
  box(ground,steel,0,.52,-.30,.48,.27,.46);
  box(ground,dark,0,.85,-.13,.42,.14,.72);
  const front=wheels[1].pivot;
  for(const u of [-.14,.14]){
    const fork=box(front,steel,u,.34,-.04,.065,.68,.07);fork.rotation.x=-.16;
  }
  box(front,color,0,.48,-.06,.41,.26,.24);
  box(front,0xffefc6,0,.56,.10,.27,.14,.10);
  box(front,dark,0,.80,-.16,.64,.065,.075);
  for(const u of [-.34,.34]){
    box(front,dark,u,.80,-.16,.12,.075,.085);
    box(front,steel,u,.93,-.12,.04,.26,.04);
    box(front,0x71818a,u,1.07,-.12,.15,.09,.075);
  }
  box(ground,0xe44848,0,.74,-1.02,.26,.11,.07);
  box(ground,steel,0,.68,-.75,.62,.09,.68);
  // Hollow cargo box, with a hinged lid and a visible parcel when open.
  const cargo=new THREE.Group();cargo.position.set(0,.78,-.70);ground.add(cargo);
  box(cargo,color,0,.04,0,.70,.08,.66);
  for(const u of [-.32,.32])box(cargo,color,u,.29,0,.06,.47,.66);
  for(const v of [-.30,.30])box(cargo,color,0,.29,v,.58,.47,.06);
  box(cargo,0xffe6a0,0,.32,-.334,.40,.13,.012);
  const lid=new THREE.Group();lid.position.set(0,.54,-.33);cargo.add(lid);
  box(lid,color,0,.035,.33,.74,.07,.68);
  box(lid,dark,0,.035,.65,.18,.08,.04);
  const parcel=box(cargo,0xb88a55,0,.20,0,.35,.25,.34);parcel.visible=false;
  batchParts(ground);batchParts(front);batchParts(cargo,[parcel]);batchParts(lid);
  const footprint={x,z,width:dimensions.width,depth:dimensions.depth,yaw:0};
  const hull={height:1.45,footprint,...(moving?{dynamicCollision:true}:{staticCollision:true}),touches(px,pz){
    const c=Math.cos(footprint.yaw),s=Math.sin(footprint.yaw),dx=px-footprint.x,dz=pz-footprint.z;
    const u=Math.max(0,Math.abs(dx*c-dz*s)-dimensions.width/2),v=Math.max(0,Math.abs(dx*s+dz*c)-dimensions.depth/2);
    return u*u+v*v<playerRadius*playerRadius;
  }};
  obstacles.push(hull);
  function pose(px,pz,yaw,left=0,right=0,throttle=0,steer=0){
    ground.position.set(px,0,pz);ground.rotation.y=yaw;
    Object.assign(footprint,{x:px,z:pz,yaw});
    const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
    Object.assign(hull,rectangleBounds(px,pz,c*dimensions.width+s*dimensions.depth,s*dimensions.width+c*dimensions.depth));
    for(const w of wheels){w.wheel.rotation.x+=(left+right)/(.62*2);if(w.front)w.pivot.rotation.y=steer*.42;}
  }
  function reset(){pose(x,z,0);for(const w of wheels)w.wheel.rotation.x=0;lid.rotation.x=0;parcel.visible=false;}
  reset();
  return {ground,ownObstacles:[hull],pose,reset,lid,parcel};
}

export function createCourierMission(context,lot,obstacles,playerRadius,canStart,onComplete){
  const {THREE,scene,camera,hud,signal,notify=()=>{},random=Math.random}=context;
  const kit=createEmergencyModels(THREE),cinematic=createCinematicEngine({THREE,hud,signal});
  const bike=motorcycle(THREE,scene,kit,obstacles,playerRadius,courierParking.x,courierParking.z,0x268c79,true,1);
  for(const [i,x] of [72.5,74.5].entries())motorcycle(THREE,scene,kit,obstacles,playerRadius,x,courierParking.z,[0xe8a13b,0x4f8ec5][i],false,i+2);
  const ring=new THREE.Group();ring.name='Courier order circle';scene.add(ring);
  kit.part(ring,'ring',0xffd65c,0,.07,0,2.05,1,2.05,true);
  ring.position.set(68.25,0,-29.15);
  const pickup=createFireCheckpoint(THREE,scene,'Courier pickup checkpoint',4.5,.62);
  const delivery=createFireCheckpoint(THREE,scene,'Courier delivery checkpoint');
  const [px,pz]=worldPoint(lot,0,-1.22),pick={x:px,z:pz,y:curb};
  const actor=createServicePerson(THREE,kit,scene,'courier','Courier cinematic player',['#d5a17a','#278b78','#344b59','#382921',1.74]);
  const customer=createServicePerson(THREE,kit,scene,'customer','Courier waiting customer',['#a97555','#cc8b55','#465b78','#332624',1.72]);
  const phone=new THREE.Group();phone.name='Courier phone';actor.rig.sockets.get('rightHand').add(phone);
  kit.part(phone,'box',0x222f3b,0,-.06,.025,.085,.15,.025);
  kit.part(phone,'box',0x8ce4c7,0,-.06,.041,.065,.12,.009,true);
  kit.part(phone,'box',0xffffff,0,-.038,.047,.050,.041,.004,true);
  kit.part(phone,'box',0x278b78,0,-.031,.050,.037,.006,.003,true);
  kit.part(phone,'box',0x278b78,0,-.043,.050,.026,.005,.003,true);
  const bag=(person,name)=>{
    const g=new THREE.Group();g.name=name;person.rig.sockets.get('rightHand').add(g);
    kit.part(g,'box',0xc79763,0,-.12,.07,.24,.28,.20);
    kit.part(g,'box',0xf3dcaa,0,-.12,.178,.055,.28,.012);
    return g;
  };
  const held=bag(actor,'Courier held order'),received=bag(customer,'Customer received order');
  const row={id:'courier',title:'Courier: Deliver an Order',total:3,current:0,complete:false};
  let world,driving,phase='idle',target,lastTarget,completed=false;
  const controls=context.guideCamera;
  const disabledExit={label:'Deliver the order first',active:false};
  function pose(person,point,yaw){
    person.root.position.set(point.x,point.y??0,point.z);person.root.rotation.y=yaw;person.root.visible=true;
    for(const name of ['rightShoulder','leftShoulder','rightElbow','leftElbow','head']){
      const joint=person.rig.joints.get(name);if(joint)joint.rotation.set(0,0,0);
    }
  }
  function reach(person,t,angle=-.95){
    const j=person.rig.joints;
    j.get('rightShoulder').rotation.x=angle*t;
    j.get('rightElbow').rotation.x=-.65*t;
    j.get('head').rotation.x=.10*t;
  }
  const shot=(eye,focus,to=eye)=>({from:eye,to,lookFrom:focus});
  const fades={fadeIn:.15,fadeOut:.18};
  function hideProps(){actor.root.visible=false;customer.root.visible=false;phone.visible=false;held.visible=false;received.visible=false;}
  function reset(){
    cinematic.cancel();driving?.reset();bike.reset();hideProps();pickup.clear();delivery.clear();
    phase='idle';target=null;row.complete=completed;row.current=completed?row.total:0;
    ring.visible=true;world?.collisionGrid.refreshDynamic();
  }
  function safeTarget(){
    const placement={obstacles,own:new Set(bike.ownObstacles),traversal:{},width:228,depth:228,collisionGrid:world.collisionGrid};
    // Keep five authored roadside destinations; choose a nearby unobstructed
    // slot on the same sidewalk if a tree or street furnishing occupies it.
    const candidates=courierDestinations.map(p=>{
      for(const shift of [0,2,-2,4,-4]){
        const dx=Math.sin(p.yaw)*shift,dz=Math.cos(p.yaw)*shift;
        const q={...p,x:p.x+dx,z:p.z+dz,nx:p.nx+dx,nz:p.nz+dz};
        if(canPlaceVehicle(q.x,q.z,p.yaw,placement,dimensions)&&
          !obstacles.some(o=>o.height>.24&&overlaps(o,q.nx,q.nz)))return q;
      }
      return null;
    }).filter(Boolean);
    if(!candidates.length)return null;
    const choices=candidates.filter(p=>!lastTarget||dist(p,lastTarget)>10);
    const pool=choices.length?choices:candidates;
    return pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];
  }
  function order(position){
    bike.reset();world.collisionGrid.refreshDynamic();target=safeTarget();
    if(!target){notify('No clear delivery destination. Try again.');return;}
    const p={x:ring.position.x,y:Math.max(0,position.y-EYE_HEIGHT),z:ring.position.z};
    pose(actor,p,Math.PI/2);phone.visible=true;held.visible=false;
    phase='ordering';ring.visible=false;
    if(!cinematic.play({...fades,scenes:[{duration:2.4,camera:shot([p.x+2.2,p.y+1.85,p.z+2.0],[p.x,p.y+1.2,p.z],[p.x+1.65,p.y+1.65,p.z+1.4])}],
      tracks:[{duration:2.4,update(t){reach(actor,Math.sin(Math.PI*clamp(t*.75)));actor.rig.joints.get('head').rotation.x=.25;actor.rig.joints.get('rightElbow').rotation.x=-1.4*Math.sin(Math.PI*clamp(t*.75));}}],
      onFinish(){hideProps();phase='pickup';row.complete=false;row.current=1;pickup.show(pick);notify('New order: collect groceries inside Sunset Mart.');}
    },{guideCamera:controls})){reset();return;}
    notify('New order received on your phone!');
  }
  function collect(){
    phase='loading';pickup.clear();
    const load={x:courierParking.x-1.0,y:0,z:courierParking.z-.65};
    const first=()=>{pose(actor,pick,Math.PI/2);held.visible=false;};
    const second=()=>{pose(actor,load,Math.PI/2);held.visible=true;};
    if(!cinematic.play({...fades,scenes:[
      {duration:2.3,camera:shot([pick.x-1.65,2.12,pick.z+2.0],[pick.x+.65,1.1,pick.z]),onEnter:first},
      {duration:2.7,transitionFade:.16,camera:shot([load.x-2.1,1.9,load.z+2.2],[bike.ground.position.x,1.0,bike.ground.position.z-.35]),onEnter:second}],
      tracks:[
        {duration:2.3,update(t){if(phase!=='loading')return;reach(actor,Math.sin(Math.PI*clamp(t*.85)));if(t>.52)held.visible=true;}},
        {start:2.3,duration:2.7,update(t){bike.lid.rotation.x=-1.35*Math.sin(Math.PI*clamp(t));reach(actor,Math.sin(Math.PI*t));if(t>.55){held.visible=false;bike.parcel.visible=true;}}}],
      onFinish(){
        actor.root.visible=false;held.visible=false;bike.lid.rotation.x=0;
        phase='delivery';row.current=2;
        pose(customer,{x:target.nx,y:floorHeight(world,target.nx,target.nz,.22),z:target.nz},turn({x:target.nx,z:target.nz},target));
        delivery.show(target);notify('Drive to the customer at the red checkpoint.');
        driving.interactions[0].act({guideCamera:controls});
        if(!driving.active)reset();
      }
    },{guideCamera:controls})){phase='pickup';actor.root.visible=false;held.visible=false;pickup.show(pick);}
  }
  function handover(){
    phase='handover';delivery.clear();
    const npc=customer.root.position, motor=bike.ground.position;
    const d=dist(npc,motor)||1,ux=(motor.x-npc.x)/d,uz=(motor.z-npc.z)/d;
    const from={x:npc.x+ux*1.05,z:npc.z+uz*1.05,y:floorHeight(world,npc.x+ux*1.05,npc.z+uz*1.05,.22)};
    pose(actor,from,turn(from,npc));customer.root.rotation.y=turn(npc,from);held.visible=true;bike.parcel.visible=false;
    const focus=[(npc.x+from.x)/2,1.15,(npc.z+from.z)/2];
    if(!cinematic.play({...fades,scenes:[{duration:2.8,camera:shot([focus[0]+uz*3.5,2.1,focus[2]-ux*3.5],focus)}],
      tracks:[{duration:2.8,update(t){const a=Math.sin(Math.PI*clamp(t*.95));reach(actor,a);reach(customer,a);if(t>.53){held.visible=false;received.visible=true;}}}],
      onFinish(){hideProps();lastTarget=target;target=null;phase='done';completed=true;row.current=row.total;row.complete=true;notify('Order delivered! You can now exit the motorcycle.');onComplete?.();}
    },{guideCamera:driving.guideCinematic})){phase='delivery';actor.root.visible=false;held.visible=false;bike.parcel.visible=true;delivery.show(target);}
    driving.syncCinematic();
  }
  hideProps();
  return {row,connect(visit){
    world=visit;
    driving=createVehicleDriving({THREE,camera,model:bike,obstacles,traversal:{getVehicleExitHeight:(x,z)=>floorHeight(world,x,z,.22)},
      collisionGrid:visit.collisionGrid,width:228,depth:228,dimensions,label:'Delivery motorcycle',
      config:{forward:12,reverse:3.2,acceleration:6.5,braking:10,turn:1.9},
      canBoard:()=>phase==='delivery'||phase==='done',getPrompt:()=>phase==='delivery'||phase==='handover'?disabledExit:undefined,
      reducedMotion:context.reducedMotion,notify});
    // Boarding is automatic after loading, not a free-standing interaction.
    reset();
  },get busy(){return !['idle','done'].includes(phase)||!!driving?.active;},
  get hint(){return {idle:'Sunset Mart: stand in the yellow courier circle to receive an order.',ordering:'Checking the phone for a new order...',pickup:'Enter Sunset Mart and follow the pickup beam.',loading:'Collecting groceries and loading the motorcycle...',delivery:'Deliver the order at the red roadside checkpoint.',handover:'Handing the order to the customer...',done:'Order delivered. Exit the motorcycle, or return to Sunset Mart for another order.'}[phase];},
  update(dt,position){
    if(!world||!position||!Number.isFinite(dt)||dt<=0)return;
    if(cinematic.active){cinematic.update(dt);driving.syncCinematic();return;}
    const onFoot=!!controls&&!driving.active&&(context.isPlayerGrounded?.()??true);
    ring.visible=(phase==='idle'||phase==='done')&&!driving.active;
    if(ring.visible&&onFoot&&canStart()&&position.y<EYE_HEIGHT+.35&&dist(position,ring.position)<.93)order(position);
    else if(phase==='pickup'&&onFoot&&position.y<EYE_HEIGHT+.45&&dist(position,pick)<.72)collect();
    else if(phase==='delivery'&&driving.active&&dist(bike.ground.position,target)<1.45&&dist(bike.ground.position,customer.root.position)<4.8)handover();
  },reset,unload(){cinematic.dispose();driving?.cancel();hideProps();ring.visible=false;pickup.clear();delivery.clear();}};
}
