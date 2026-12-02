import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { createMilitaryHuman, mountHelmet, hex } from './humanoid.js';
import { fence, lookout, repairTank } from './layout.js';
import { ink } from './scenery.js';
import { selectPatrolSegment } from './ambient-patrols.js';
import { playerBlocksMotion } from './actor-barriers.js';
import { createRoadsidePlacement } from './roads.js';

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
  const actorSites=[],actorRoutes=[];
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
    if(parent===kit.scene){actorSites.push([x,z]);if(route)actorRoutes.push([x,z,route[0],route[1]]);}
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
    // Props attach to the same rig as the hand gestures; no independent meshes
    // are allocated while animating.
    const hand=side=>rig.joints.get(side+'Wrist')??rig.joints.get(side+'Hand')??rig.joints.get(side+'Elbow');
    const held=(name,side)=>{
      const joint=hand(side),fallback=joint===rig.joints.get(side+'Elbow');
      return group(name,0,fallback?-.32:-.07,0,0,joint);
    };
    if(action==='radio'){
      const radio=held('Handheld military radio','right');
      add(radio,'box',0x25383d,0,0,.045,.12,.22,.095);
      add(radio,'box',0x7b8e7d,0,.035,.096,.072,.045,.012);
      add(radio,'box',0x33464b,0,.17,.045,.025,.17,.025);
      add(radio,'box',0x78d8a5,.035,.065,.100,.021,.02,.012,[],true);
    }
    if(action==='binocular'){
      const scope=group('Handheld observation binoculars',0,.025,.25,0,head);
      for(const side of [-1,1]){
        add(scope,'drum',0x344850,side*.073,0,.06,.064,.17,.064,[Math.PI/2,0,0]);
        add(scope,'drum',0x79a6ae,side*.073,0,.15,.046,.015,.046,[Math.PI/2,0,0]);
      }
      add(scope,'box',0x4f686b,0,0,.055,.14,.07,.07);
    }
    if(action==='weights'){
      for(const side of ['right','left']){
        const weight=held('Exercise dumbbell',side);
        add(weight,'drum',0x748689,0,0,0,.025,.30,.025,[0,0,Math.PI/2]);
        for(const xx of [-.13,.13]){
          add(weight,'octagon',0x34454a,xx,0,0,.095,.085,.095,[0,0,Math.PI/2]);
        }
      }
    }
    if(action==='clipboard'){
      const board=group('Inventory checklist',0,.02,.38,0,chest);
      board.rotation.x=-.25;
      add(board,'box',0x986d49,0,0,0,.32,.028,.25);
      add(board,'box',0xe8e6cd,0,.021,0,.28,.014,.22);
      for(const zz of [-.06,0,.06])add(board,'box',0x83958a,0,.03,zz,.19,.006,.012);
      add(board,'box',0x6f8386,0,.039,-.10,.13,.024,.045);
    }
    let broom;
    if(action==='sweep'){
      broom=group('Ground cleaning broom',0,0,.48,0,npc);
      add(broom,'drum',0xb38b5c,0,.62,0,.025,1.15,.025);
      add(broom,'box',0x936a42,0,.085,0,.33,.10,.13);
      add(broom,'box',0xd5b16d,0,.034,0,.35,.068,.15);
    }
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
          gait=Math.abs(direction)*(action==='jog'?.82:.43);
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
      // Extra ambient actions, independent of mission-owned salute gestures.
      const t=time*1.9+index*.91;
      if(action==='radio'){
        head.rotation.x=.10+Math.sin(t*.4)*.05;
        head.rotation.y=Math.sin(t*.35)*.16;
        arms[0].rotation.set(-.76,0,-.26);
        elbows[0].rotation.x=-1.85;
        arms[1].rotation.x=-.20-.18*Math.sin(t);
        elbows[1].rotation.x=-.38;
        return;
      }
      if(action==='binocular'){
        head.rotation.y=Math.sin(t*.32)*.30;
        head.rotation.x=-.10+Math.sin(t*.4)*.05;
        for(let i=0;i<2;i++){
          arms[i].rotation.set(-1.12,0,i===0?-.04:.04);
          elbows[i].rotation.x=-1.67;
        }
        chest.rotation.y=head.rotation.y*.28;
        return;
      }
      if(action==='weights'){
        for(let i=0;i<2;i++){
          arms[i].rotation.set(-.12,0,i===0?-.10:.10);
          elbows[i].rotation.x=-.15-1.85*(.5+.5*Math.sin(t+i*Math.PI));
        }
        head.rotation.x=.08;core.position.y=.79+Math.sin(t)*.008;
        return;
      }
      if(action==='stretch'){
        const stretch=.5+.5*Math.sin(t*.55);
        core.rotation.z=.10*Math.sin(t*.55);
        for(let i=0;i<2;i++){
          arms[i].rotation.set(-.15-.33*stretch,0,(i===0?-1:1)*(1.0+1.7*stretch));
          elbows[i].rotation.x=-.14;
        }
        head.rotation.x=.04;
        return;
      }
      if(action==='clipboard'){
        head.rotation.x=.38+.06*Math.sin(t*.5);
        arms[1].rotation.set(-.68,0,.04);elbows[1].rotation.x=-1.04;
        arms[0].rotation.set(-.75+Math.sin(t*2)*.07,0,-.08);
        elbows[0].rotation.x=-1.05+.09*Math.sin(t*2);
        return;
      }
      if(action==='sweep'){
        const sweep=Math.sin(t);
        broom.rotation.set(-.26,0,sweep*.22);
        broom.position.x=sweep*.13;
        chest.rotation.y=sweep*.16;
        head.rotation.x=.22;
        arms[0].rotation.set(-.85,0,-.12+sweep*.09);elbows[0].rotation.x=-.65;
        arms[1].rotation.set(-.50,0,.12+sweep*.09);elbows[1].rotation.x=-.72;
        return;
      }
      if(action==='jog'){
        core.position.y=.79+(stopped?0:Math.abs(Math.sin(phase))*gait*.12);
        chest.rotation.x=stopped?0:.13;
        for(const elbow of elbows)elbow.rotation.x=stopped?0:-1.02;
      }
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
  person('Lookout checkpoint guard', 'guard', lookout.x - 1.24, lookout.z - 1.51, .18, 'idle', null, lookout.height);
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
  // Run after lighting, forklift and other props have reserved their space.
  // Use the actual apron/road meshes to avoid putting stationary people in traffic.
  function populateExtraActivities(){
    const roadside=createRoadsidePlacement(kit);
    function routeDistance(x,z,[ax,az,bx,bz]){
      const dx=bx-ax,dz=bz-az,len=dx*dx+dz*dz;
      const t=len?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len)):0;
      return Math.hypot(x-ax-dx*t,z-az-dz*t);
    }
    function free(x,z,r=1){
      // Reserve helicopter/pads, supply forklift zone, lift and vehicle-test routes.
      if(Math.hypot(x-21,z+35)<12||Math.hypot(x-5,z+43)<5||
        Math.hypot(x-39,z+27)<5||Math.hypot(x+39.5,z+37)<14||
        (x>36&&x<55&&z>8&&z<23))return false;
      return clearSite(x,z,r)&&!actorRoutes.some(route=>routeDistance(x,z,route)<r+.9)
        &&Boolean(roadside(x,z,0));
    }
    const grid=(xs,zs)=>zs.flatMap(z=>xs.map(x=>[x,z]));
    const fitness=grid([-21,-18,-15,-12,-9,-6],[-45,-43,-41,-27,-25,14,16]);
    const command=grid([-25,-22,-19,-9,-6,-3,0],[6,9,12,15]);
    const logistics=grid([14,17,34,37,39,54],[9,12,15,17]);
    const yard=grid([-55,-52,-49,-40,-37,-34],[-14,1,12,16,19,29,32,41]);
    const south=grid([-23,-20,-17,-14,-11,-8,-5,15,18,21,24,27,30],[28,31,39,42,45]);
    const air=grid([-5,-2,9,12,31,34,46,49,52],[-46,-40,-33,-23,-20]);
    const all=[...fitness,...command,...logistics,...yard,...south,...air];
    const tasks=[
      ['Radio operator','guard','radio',command],
      ['Radio operator','guard','radio',air],
      ['Observation soldier','guard','binocular',air],
      ['Observation soldier','guard','binocular',south],
      ['Dumbbell training soldier','guard','weights',fitness],
      ['Dumbbell training soldier','guard','weights',fitness],
      ['Stretching soldier','guard','stretch',fitness],
      ['Stretching soldier','guard','stretch',south],
      ['Inventory soldier','crew','clipboard',logistics],
      ['Inventory soldier','crew','clipboard',yard],
      ['Cleaning soldier','crew','sweep',yard],
      ['Cleaning soldier','crew','sweep',command],
    ];
    const counts=new Map();
    for(const [name,role,action,preferred] of tasks){
      const site=[...preferred,...all].find(([x,z])=>free(x,z,1.1));
      if(!site)continue;
      const n=(counts.get(name)??0)+1;counts.set(name,n);
      person('Extra '+name+' '+n,role,...site,(n%2?0:Math.PI/2),action);
    }
    // Two joggers run short clear routes on the apron, not on the road.
    const jogCandidates=[...south,...fitness,...yard];
    for(let i=0;i<2;i++){
      let chosen;
      for(const [x,z] of jogCandidates){
        for(const [dx,dz] of [[5,0],[-5,0],[0,5],[0,-5]]){
          if(Array.from({length:11},(_,k)=>k/10).every(t=>free(x+dx*t,z+dz*t,.75))){
            chosen=[x,z,x+dx,z+dz];break;
          }
        }
        if(chosen)break;
      }
      if(!chosen)continue;
      const [x,z,ex,ez]=chosen;
      person('Extra Jogging soldier '+(i+1),'guard',x,z,Math.atan2(ex-x,ez-z),'jog',[ex,ez,1.03]);
    }
  }
  const sleeper={point:{x:localPoint.x,y:localPoint.y,z:localPoint.z},wake(){if(wakeTime<0)wakeTime=0;},get ready(){return wakeTime>=1.25;}};
  return {
    sleeper,
    populateExtraActivities,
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
