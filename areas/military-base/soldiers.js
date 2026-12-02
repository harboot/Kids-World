import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { createMilitaryHuman, mountHelmet, hex } from './humanoid.js';
import { fence, lookout, repairTank } from './layout.js';
import { ink } from './scenery.js';
import { selectPatrolSegment } from './ambient-patrols.js';
import { playerBlocksMotion } from './actor-barriers.js';
import { createRoadsidePlacement } from './roads.js';
import { createSoldierActivity } from './soldier-activities.js';

const uniforms = {
  guard: { jacket: 0x5c8e67, trousers: 0x516950, helmet: 0xa5aa65, vest: 0x41655b, patch: 0xe0b554 },
  crew: { jacket: 0x679ba1, trousers: 0x43657a, helmet: 0xf1bc58, vest: 0x5e6e57, patch: 0xebc777 },
  medic: { jacket: 0xe1e4cb, trousers: 0x607e7f, helmet: 0x8ca998, vest: 0x679a91, patch: 0xbc5448 },
};
const skinTones = [0xd3a173, 0xae7956, 0xe0b38b, 0x885b44, 0xc89270, 0x996949];

export function buildSoldiers(kit, moving, actors, playerRadius) {
  const { group, groundShadow } = kit;
  const { add } = moving;
  const poses = [];
  const actorSites=[], patrolSegments=[];
  const gestures = new Map();
  // The model faces +Z, so its right shoulder is on local -X.
  const { THREE } = kit;
  const down = new THREE.Vector3(0,-1,0);
  const upperLength=.25, lowerLength=.30;
  const upperSalute=new THREE.Quaternion().setFromUnitVectors(down,new THREE.Vector3(-.16,.19,.045).normalize());
  const lowerSaluteWorld=new THREE.Quaternion().setFromUnitVectors(down,new THREE.Vector3(.255,.16,.085).normalize());
  const lowerSalute=upperSalute.clone().invert().multiply(lowerSaluteWorld);
  function salutePose(arms, amount) {
    const t=THREE.MathUtils.clamp(amount,0,1);
    const right=arms[0];
    right.rotation.set(0,0,-.08);
    right.quaternion.slerp(upperSalute,t);
    right.getObjectByName('rightElbow').quaternion.identity().slerp(lowerSalute,t);
  }

  function person(name, role, x, z, yaw, action = 'idle', route = null, elevation = 0, parent = kit.scene) {
    const index = poses.length;
    const skin = skinTones[index % skinTones.length];
    const colors = uniforms[role];
    const npc = group(name, x, elevation, z, yaw, parent);
    if(parent===kit.scene){actorSites.push([x,z]);if(route)patrolSegments.push([x,z,route[0],route[1]]);}
    const rig=createMilitaryHuman(kit,moving,npc,{
      id:'military-'+index,body:{preset:role==='guard'?'muscular':'normal',height:1.68,
        shoulderWidth:.49,hipWidth:.218,armThickness:1.04,legThickness:1.03,headSize:1.04},
      skin:{color:hex(skin)},face:{preset:['square','oval','round'][index%3],
        expression:role==='guard'?'serious':'neutral',eyeSize:.94,noseSize:[.91,1.03,1.12][index%3]},
      hair:{style:index%3===0?'bald':'buzz_cut',color:['#302b29','#4c382b','#211e20'][index%3]},
      clothing:{top:{style:'long_sleeve_shirt',color:hex(colors.jacket),trimColor:hex(colors.vest)},
        bottom:{style:'trousers',color:hex(colors.trousers),trimColor:hex(colors.trousers)},
        footwear:{style:'boots',color:hex(ink.dark),trimColor:'#26333d'}}
    },{
      dimensions:{upperArmLength:upperLength,forearmLength:lowerLength,thighLength:.335,shinLength:.334},
      joints:{hips:{position:[0,.79,0]},spine:{position:[0,.14,0]},chest:{position:[0,.17,0]},
        neck:{position:[0,.238,0]},head:{position:[0,.092,.014]},
        leftHip:{position:[.109,-.023,0]},rightHip:{position:[-.109,-.023,0]},
        leftShoulder:{position:[.245,.13,0]},rightShoulder:{position:[-.245,.13,0]}}
    });
    const core=rig.joints.get('hips'),spine=rig.joints.get('spine'),chest=rig.joints.get('chest');
    const head=rig.joints.get('head');
    const arms=['right','left'].map(side=>rig.joints.get(side+'Shoulder'));
    const elbows=['right','left'].map(side=>rig.joints.get(side+'Elbow'));
    const legs=['right','left'].map(side=>rig.joints.get(side+'Hip'));
    const knees=['right','left'].map(side=>rig.joints.get(side+'Knee'));
    const ankles=['right','left'].map(side=>rig.joints.get(side+'Ankle'));
    // Only role-specific kit is added over shared clothing. Slim vest panels
    // and insignia sit on the chest; no legacy collar, torso or belt overlays.
    const vest=group('Military utility vest',0,0,0,0,chest);
    add(vest,'box',colors.vest,0,.065,.135,.29,.245,.045);
    add(vest,'box',colors.vest,0,.055,-.127,.29,.245,.040);
    for(const sign of [-1,1]){
      add(vest,'box',colors.vest,sign*.118,.105,.113,.060,.204,.040,[0,0,sign*.13]);
      add(vest,'box',colors.vest,sign*.081,-.007,.162,.106,.075,.040);
    }
    add(vest,'box',colors.patch,.092,.132,.161,.080,.036,.012);
    if(role==='medic'){
      add(vest,'box',0xf0e7cd,-.085,.133,.163,.077,.073,.010);
      add(vest,'box',colors.patch,-.085,.133,.170,.020,.055,.008);
      add(vest,'box',colors.patch,-.085,.133,.171,.055,.020,.008);
    }
    mountHelmet(kit,moving,head,colors.helmet,role,1.68/1.82*1.04);
    if (!route && action !== 'sleep') groundShadow(npc, .143, -.11, .84, .68, .048);
    if (route?.length > 2) moving.groundShadow(npc, .06, -.05, .84, .68, .048);
    let bag;
    if(action==='boxing'){
      // Each soldier trains on their own freestanding padded bag.
      const stand=group(name+' training bag stand',0,0,.79,0,npc);
      kit.part(stand,'drum',0x3a4548,0,.085,0,.36,.17,.36);
      kit.part(stand,'drum',0x77868a,0,.49,0,.07,.69,.07);
      bag=group('Boxing bag swinging pad',0,.82,0,0,stand);
      add(bag,'drum',0x824c3d,0,.40,0,.235,.75,.235);
      add(bag,'drum',0x353f44,0,.09,0,.24,.07,.24);
      add(bag,'drum',0x353f44,0,.75,0,.24,.07,.24);
      kit.solid(stand,0,0,.55,.55,1.60);
      for(const side of ['left','right']){
        const hand=rig.joints.get(side+'Wrist')??rig.joints.get(side+'Hand');
        if(hand)add(hand,'cap',0xa95341,0,-.065,0,.085,.10,.085);
      }
    }
    if(action==='map'){
      const map=group('Unfolded field map',0,.015,.415,0,chest);
      map.rotation.x=-.12;
      add(map,'box',0xe4d7aa,0,0,0,.51,.014,.34);
      for(const xx of [-.16,0,.16])add(map,'box',0xa9ae84,xx,.010,0,.009,.006,.31);
      for(const zz of [-.10,0,.10])add(map,'box',0xa9ae84,0,.010,zz,.48,.006,.009);
      add(map,'box',0x51859a,-.10,.016,.015,.035,.006,.29,[0,.35,0]);
      add(map,'box',0x9c7750,.07,.016,.04,.29,.006,.018,[0,-.5,0]);
      add(map,'box',0x9d5143,.14,.021,-.06,.038,.006,.038);
    }
    const activity=createSoldierActivity(kit,moving,rig,action);
    const shouldPose = createAnimationDistanceGate();
    const radius=.36;
    if(action!=='sleep')actors?.add(npc,radius,1.75);
    let routeTime=0,lastTime=0;
    poses.push((time, viewer, dt, player) => {
      const elapsed=time===0?0:Math.max(0,time-lastTime);
      lastTime=time;
      if(time===0)routeTime=0;
      let phase = time * (action === 'march' ? 7.1 : 5.8) + index * (action === 'march' ? .055 : .48);
      let gait = action === 'march' ? .53 : 0;
      let stopped=false;
      if (route) {
        const [endX, endZ, rate = .31] = route;
        const nextTime=routeTime+elapsed;
        const progress = .5 - .5 * Math.cos(nextTime * rate);
        const nx=x+(endX-x)*progress,nz=z+(endZ-z)*progress;
        stopped=time!==0&&playerBlocksMotion(player,npc.position.x,npc.position.z,nx,nz,radius+.12,elevation,1.75,playerRadius);
        if(!stopped){
          routeTime=nextTime;
          npc.position.x=nx;npc.position.z=nz;
          const direction=Math.sin(routeTime*rate);
          const turn=route.length>2?Math.PI*(.5-.5*Math.tanh(direction*8)):(direction<0?Math.PI:0);
          npc.rotation.y=Math.atan2(endX-x,endZ-z)+turn;
          gait=Math.abs(direction)*(action==='jog'?.80:.43);
        }else gait=0;
        phase=routeTime*(action==='jog'?10.5:5.8)+index*.48;
      } else if(action==='march' && playerBlocksMotion(player,x,z,x,z,radius+.18,elevation,1.75,playerRadius)) {
        gait=0;stopped=true;
      }
      // Navigation above always advances; only decorative joint poses are throttled.
      // The sleeper has a separate mission-owned pose and is never throttled.
      if (action !== 'sleep' && !shouldPose(dt, viewer, npc.position, stopped || gestures.has(name))) return;
      core.position.y=.79+(action==='idle'?0:Math.abs(Math.sin(phase))*gait*.07);
      spine.position.y=.14+(action==='idle'?Math.sin(time*2.1+index)*.006:0);
      head.rotation.y = Math.sin(time * .9 + index * .72) * (action === 'idle' ? .16 : .04);
      for (const [i, arm] of arms.entries()) {
        const swing = Math.sin(phase + i * Math.PI);
        arm.rotation.x = (action === 'idle' ? Math.sin(time * 1.8 + index + i) * .065 : swing * gait);
        arm.rotation.z = i === 0 ? -.08 : .08;
        elbows[i].quaternion.identity();
        legs[i].rotation.x=-swing*gait*.77;
        knees[i].rotation.x=Math.max(0,-swing)*gait*.65;
        ankles[i].rotation.x=-legs[i].rotation.x-knees[i].rotation.x;
      }
      if(action==='jog'){
        core.position.y=.79+(stopped?0:Math.abs(Math.sin(phase))*gait*.12);
        chest.rotation.x=stopped?0:.13;
        for(const elbow of elbows)elbow.rotation.x=stopped?0:-1.02;
      }
      if(activity){activity(time,index,stopped);return;}
      // Non-mission activities use the same throttled rig update as patrols.
      if(action==='boxing'){
        const t=time*2.35+index*.97;
        const punches=[Math.pow(Math.max(0,Math.sin(t)),5),Math.pow(Math.max(0,-Math.sin(t)),5)];
        core.position.y=.775+Math.sin(t*2)*.012;
        chest.rotation.y=(punches[0]-punches[1])*.12;
        head.rotation.x=.045;
        for(let i=0;i<2;i++){
          const p=punches[i];
          arms[i].rotation.set(-.70-.79*p,0,i===0?-.12:.12);
          elbows[i].rotation.x=-1.70+1.62*p;
          legs[i].rotation.x=i===0?-.08:.08;
          knees[i].rotation.x=.13;
          ankles[i].rotation.x=-legs[i].rotation.x-knees[i].rotation.x;
        }
        bag.rotation.x=(punches[0]+punches[1])*.11;
        return;
      }
      if(action==='talk'){
        const t=time*.87;
        const speaking=Math.max(0,Math.sin(t+(index%2)*Math.PI));
        head.rotation.x=Math.sin(time*2.3)*.06;
        head.rotation.y=Math.sin(time*.8)*.09;
        arms[0].rotation.x=-.20-.65*speaking;
        elbows[0].rotation.x=-.30-.80*speaking;
        arms[0].rotation.z=-.13-.14*speaking;
        arms[1].rotation.x=-.10-.18*speaking;
        elbows[1].rotation.x=-.25*speaking;
        return;
      }
      if(action==='map'){
        head.rotation.x=.38+Math.sin(time*.8)*.045;
        head.rotation.y=Math.sin(time*.65)*.10;
        for(let i=0;i<2;i++){
          arms[i].rotation.set(-.70,0,i===0?-.035:.035);
          elbows[i].rotation.x=-1.03;
        }
        return;
      }
      const gesture = gestures.get(name);
      if (gesture) {
        const envelope = Math.min(1, gesture.time / .24, (gesture.duration - gesture.time) / .33);
        if (gesture.type === 'salute') {
          core.position.y=.79;spine.position.y=.14;
          head.rotation.set(0,0,0);
          arms[1].rotation.set(0,0,.08);
          for(const chain of [legs,knees,ankles])for(const joint of chain)joint.rotation.x=0;
          salutePose(arms,Math.min(1,gesture.time/.30));
        } else {
          for (const arm of arms) arm.rotation.x = -1.27 * envelope;
          head.rotation.x = .18 * envelope;
        }
      } else head.rotation.x = 0;
    });
    return {npc,rig,core,spine,head,arms,elbows,legs,knees,ankles};
  }

  person('South Gate guard west', 'guard', -3.08, fence.south - 3.1, .23);
  person('South Gate guard east', 'guard', 3.12, fence.south - 3.3, -.23);
  person('West checkpoint guard', 'guard', -63.8, 4.4, Math.PI / 2);
  person('North checkpoint guard', 'guard', -6.25, -59.2, 0);
  person('East checkpoint guard', 'guard', 66.8, -4.0, -Math.PI / 2);
  person('Flight line patrol', 'guard', 12.05, -41.6, 0, 'patrol', [12.05, -35.5]);
  person('West road patrol', 'guard', -60.0, -14.7, 0, 'patrol', [-60.0, -1.5]);
  for (const [row, z] of [10.7, 12.65].entries()) {
    for (const [column, x] of [-16.55, -14.8, -13.05].entries()) {
      person('Courtyard formation ' + (row * 3 + column + 1), 'guard', x, z, Math.PI, row ? 'march' : 'idle');
    }
  }
  person('Workshop technician', 'crew', -42.0, 33.2, -.81);
  person('Robot hangar technician', 'crew', -29.1, -28.3, -.61);
  person('Garage checkpoint guard', 'guard', 51.78, 40.3, -.45);
  person('Lookout checkpoint guard', 'guard', lookout.x + 1.65, lookout.z + 1.58, Math.PI/2, 'idle', null, lookout.height);
  person('Tank mechanic', 'crew', repairTank.x + 3.03, repairTank.z + .35, -Math.PI / 2);
  person('Flight line ground crew', 'crew', 41.0, -22.05, -1.75);
  person('Field medic', 'medic', 23.1, 4.64, .28);
  person('Ambulance medic', 'medic', 33.9, 8.15, -.63);
  person('Logistics crew', 'crew', 48.05, 11.71, .44);

  const hall=kit.scene.getObjectByName('Barracks 01');
  const sleeperModel=person('Barracks sleeping soldier','guard',-4.06,4.53,0,'sleep',null,.915,hall);
  const {npc,core,spine,head,arms,elbows,legs,knees,ankles}=sleeperModel;
  const localPoint=new kit.THREE.Vector3(-2.65,.135,3.75);
  hall.updateWorldMatrix(true,false);hall.localToWorld(localPoint);
  let wakeTime=-1;
  function poseSleeper(dt) {
    if(wakeTime>=0)wakeTime=Math.min(1.3,wakeTime+dt);
    const a=Math.max(0,Math.min(1,wakeTime/.55));
    const b=Math.max(0,Math.min(1,(wakeTime-.55)/.45));
    npc.position.set(-4.06+1.31*a,.135+.78*(1-a),4.53-.78*a);
    npc.rotation.set(-Math.PI/2*(1-a),Math.PI/2*a,0,'YXZ');
    core.position.y=.79;spine.position.y=.14;head.rotation.set(0,0,0);
    for(const leg of legs)leg.rotation.x=-Math.PI/2*a*(1-b);
    for(const knee of knees)knee.rotation.x=Math.PI/2*a*(1-b);
    for(const ankle of ankles)ankle.rotation.x=0;
    for(const [i,arm] of arms.entries()){
      arm.rotation.set(0,0,i===0?-.08:.08);
      elbows[i].quaternion.identity();
    }
    if(wakeTime>=1) salutePose(arms,Math.min(1,(wakeTime-1)/.22));
  }
  poseSleeper(0);
  actors?.add(npc,.36,1.75,()=>wakeTime>=.95);
  // Additional background guards use separate road-side corridors, avoiding
  // the formation, mission NPCs and helicopter pad. Keep original rig IDs.
  const patrols = [
    [[-60,25],[-60,39]], [[-54,-50],[-37,-50]],
    [[-29,-49],[-15,-49]], [[59,-39],[59,-23]],
    [[59,-13],[59,1]], [[58,24],[58,38]],
    [[-25,49],[-10,49]], [[-26,20],[-10,20]],
  ];
  for (const [i, [start, end]] of patrols.entries()) {
    const segment = selectPatrolSegment(kit.obstacles, start, end, .70);
    if (!segment) continue;
    const [[x,z],[endX,endZ]] = segment;
    const rate = (2.15 + (i % 3) * .24) / Math.hypot(endX-x,endZ-z);
    person('Ambient soldier patrol '+(i+1), 'guard', x, z,
      Math.atan2(endX-x,endZ-z)+Math.PI/2, 'patrol', [endX,endZ,rate]);
  }
  // Choose unobstructed sites near the training court and headquarters,
  // leaving the existing mission paths and formation untouched.
  function clearSite(x,z,r=.85){
    if(actorSites.some(([a,b])=>Math.hypot(x-a,z-b)<r+.45))return false;
    return !kit.obstacles.some(o=>{
      if(o.dynamicCollision||o.height<=.18)return false;
      const p=o.footprint;
      if(!p)return x>=o.left-r&&x<=o.right+r&&z>=o.front-r&&z<=o.back+r;
      const a=x-p.x,b=z-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      return Math.abs(a*c-b*s)<p.width/2+r&&Math.abs(a*s+b*c)<p.depth/2+r;
    });
  }
  function chooseSite(candidates,r,accept=()=>true){
    for(const [x,z] of candidates)if(clearSite(x,z,r)&&accept(x,z))return [x,z];
    return null;
  }
  const trainingSites=[];
  for(const z of [-43.7,-44.8,-42.6,-26.5,-25.1])for(const x of [-19.2,-16.5,-13.8,-11.1,-21.9])trainingSites.push([x,z]);
  for(let i=0;i<3;i++){
    const site=chooseSite(trainingSites,1.05,(x,z)=>clearSite(x,z+.79,.50));
    if(site)person('Boxing practice soldier '+(i+1),'guard',...site,0,'boxing');
  }
  const socialSites=[[-21.6,14.5],[-23.7,13.8],[-19.2,15.5],[-24.6,7],[-6.5,13.8],[-5.5,16.5],[-36.2,13.5],[-35.8,16.1]];
  const talk=chooseSite(socialSites,.85,(x,z)=>clearSite(x+1.35,z,.85));
  if(talk){
    const [x,z]=talk;
    person('Conversation soldier 1','guard',x,z,Math.PI/2,'talk');
    person('Conversation soldier 2','guard',x+1.35,z,-Math.PI/2,'talk');
  }
  const mapSite=chooseSite([[-7.2,11.8],[-21.2,8.6],[-22.5,16.1],...socialSites],.80);
  if(mapSite)person('Field map reading soldier','guard',...mapSite,.25,'map');
  // Background jobs stay on pedestrian aprons, not the vehicle lanes.
  // Candidate search is load-time only; no new raycasts in the frame loop.
  const place=createRoadsidePlacement(kit);
  const jobs=[
    ['Radio operator','guard','radio',-24.8,14.4,.40],
    ['Lookout observer','guard','binoculars',-50.6,-44.8,Math.PI],
    ['Stretching soldier','guard','stretch',-20.4,-43.3,.18],
    ['Squat training soldier','guard','squat',-24.0,-42.3,.18],
    ['Weight training soldier','guard','dumbbell',-23.5,-30.0,.2],
    ['Barracks yard cleaner','crew','sweep',-36.4,16.0,1.4],
    ['Supply inventory checker','crew','clipboard',54.0,9.1,-.50],
    ['Water break soldier','guard','drink',-34.5,12.4,.30],
    ['Supply parcel handler','crew','crate',54.3,-13.2,.35],
    ['Equipment service mechanic','crew','wrench',-36.5,36.5,Math.PI],
    ['Ground crew signaler','crew','signal',50.8,-21.0,Math.PI],
    ['Equipment diagnostics soldier','crew','tablet',-19.4,39.6,.45],
  ];
  const reserved=(x,z)=>{
    // Preserve the hospital entrance, lift approach, helipad and forklift aisle.
    if(Math.hypot(x-21,z+35)<12.5||Math.hypot(x+39.5,z+30.1)<4.2||
      Math.hypot(x-24.4,z-3)<4.6||(x>36&&x<54&&z>13&&z<23))return true;
    return patrolSegments.some(([ax,az,bx,bz])=>{
      const dx=bx-ax,dz=bz-az,len=dx*dx+dz*dz;
      const t=len?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len)):0;
      return Math.hypot(x-ax-t*dx,z-az-t*dz)<1.25;
    });
  };
  for(const [name,role,action,x,z,yaw] of jobs){
    let site=null;
    for(let radius=0;radius<=7&&!site;radius+=.75){
      const samples=radius===0?1:16;
      for(let i=0;i<samples;i++){
        const a=i*2*Math.PI/samples,px=x+radius*Math.cos(a),pz=z+radius*Math.sin(a);
        if(!clearSite(px,pz,1.0)||reserved(px,pz)||!place(px,pz,0))continue;
        site=[px,pz];break;
      }
    }
    if(site)person('Ambient duty '+name,role,...site,yaw,action);
  }
  function addJoggers(){
    // Choose two short pedestrian-apron routes after all static scene objects
    // have been registered; preserve the existing duty soldiers and patrols.
    const roadside=createRoadsidePlacement(kit);
    const spots=[];
    for(const z of [28,31,39,42,45,-43,-41,-27,14,16,12,19])
      for(const x of [-23,-20,-17,-14,-11,-8,-5,15,18,21,24,27,-55,-52,-49,-40,-37,-34])spots.push([x,z]);
    for(let i=0;i<2;i++){
      let route;
      for(const [x,z] of spots){
        for(const [dx,dz] of [[5,0],[-5,0],[0,5],[0,-5]]){
          if(Array.from({length:11},(_,k)=>k/10).every(t=>{
            const px=x+dx*t,pz=z+dz*t;
            return !reserved(px,pz)&&clearSite(px,pz,.85)&&Boolean(roadside(px,pz,0));
          })){route=[x,z,x+dx,z+dz];break;}
        }
        if(route)break;
      }
      if(!route)continue;
      const [x,z,ex,ez]=route;
      person('Ambient jogger '+(i+1),'guard',x,z,Math.atan2(ex-x,ez-z),'jog',[ex,ez,1.03]);
    }
  }
  for(const [name,x,z,yaw] of [['West lookout',-65,55,-Math.PI/2],['Northwest lookout',-65,-58,Math.PI],['Northeast lookout',65,-58,Math.PI/2]]){
    person(name+' tower guard','guard',x,z,yaw,'radio',null,lookout.height);
  }
  const sleeper={point:{x:localPoint.x,y:localPoint.y,z:localPoint.z},wake(){if(wakeTime<0)wakeTime=0;},get ready(){return wakeTime>=1.25;}};
  return {
    sleeper,
    addJoggers,
    cue(name, type) {
      gestures.set(name, { type, time: 0, duration: type === 'salute' ? Infinity : 1.12 });
    },
    reset() { gestures.clear(); wakeTime=-1; poseSleeper(0); },
    update(time, dt, viewer, player) {
      for (const [name, gesture] of gestures) {
        gesture.time = gesture.type === 'salute' ? Math.min(.30,gesture.time+dt) : gesture.time+dt;
        if (gesture.time >= gesture.duration) gestures.delete(name);
      }
      for (const pose of poses) pose(time, viewer, dt, player);
      poseSleeper(dt);
    },
  };
}
