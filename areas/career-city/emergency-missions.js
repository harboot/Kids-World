import { collisionCandidates } from '../../core/collision-grid.js';
import { createMissionCheckpoint } from '../../core/mission-checkpoint.js';
import { createDynamicMissions } from '../../core/dynamic-missions.js';
import { createCinematicEngine } from '../../core/cinematic.js';
import { rectangleBounds } from '../../core/geometry.js';
import { floorHeight, overlaps } from '../../core/movement.js';
import { createDispatchMarker, createFireEffects, createStretcher } from './emergency-effects.js';
import { incidents, services, policeParking } from './emergency-layout.js';
import { createEmergencyModels } from './emergency-models.js';
import { createServicePerson, createSuspect, stationStaff } from './emergency-people.js';
import { createNpcWalk } from '../../core/humanoid/walk.js';
import { buildServiceVehicle, driveServiceVehicle } from './emergency-vehicles.js';
import { cannonCamera, cannonMount } from './fire-engine-controls.js';
import { createMedicalRescue } from './medical-rescue.js';

const dispatchCue = [[580, { duration: 0.12, level: 0.13 }], [780, { duration: 0.22, level: 0.12 }]];
const successCue = [[530, { duration: 0.13, level: 0.13 }], [715, { duration: 0.13, level: 0.13 }],
  [905, { duration: 0.22, level: 0.13 }]];
const sirenCue = [[580, { endPitch: 920, duration: 0.34, level: 0.105, wave: 'triangle' }],
  [920, { endPitch: 580, duration: 0.41, level: 0.105, wave: 'triangle' }]];
const hoseCue = [[128, { endPitch: 151, duration: 0.29, level: 0.11, wave: 'triangle' }]];

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const turn = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function relative(model, u, v, y = 0) {
  const { position, rotation } = model.ground;
  const c = Math.cos(rotation.y), s = Math.sin(rotation.y);
  return { x: position.x + c * u + s * v, z: position.z - s * u + c * v, y: position.y + y };
}

function registerActorFootprint(obstacles, width, depth, height) {
  // Actors remain accessible on foot, but the vehicle controller treats their
  // footprint as solid. Hidden actors stay out of the spatial grid.
  const footprint = { x: 0, z: 0, width, depth, yaw: 0 };
  const obstacle = { height: -Infinity, dynamicCollision: true, footprint, touches: () => false };
  obstacles.push(obstacle);
  return (actor, offset = 0) => {
    if (!actor.visible) {
      Object.assign(obstacle, { height: -Infinity, left: NaN, right: NaN, front: NaN, back: NaN });
      return;
    }
    const { x, z } = actor.position, yaw = actor.rotation.y;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const px = x + offset * sin, pz = z + offset * cos;
    Object.assign(footprint, { x: px, z: pz, yaw });
    Object.assign(obstacle, rectangleBounds(px, pz, Math.abs(cos) * width + Math.abs(sin) * depth,
      Math.abs(sin) * width + Math.abs(cos) * depth), { height });
  };
}

export function buildEmergencyServices({ THREE, scene, camera, hud, signal, obstacles, bounds, playerRadius,
  reducedMotion = () => false, playCue = () => {}, notify = () => {}, completeLevel = () => {}, idleHint = () => 'Drive an emergency vehicle to take a call.', canBoardExternal = () => true, random }) {
  const kit = createEmergencyModels(THREE);
  const cinematic=createCinematicEngine({THREE,hud,signal});
  const fleet = Object.fromEntries(services.map(service => [service.id, {
    service, model: buildServiceVehicle(THREE, scene, kit, service, obstacles, playerRadius),
    distanceDriven: 0, previous: null, sirenWait: 0,
  }]));
  const fireService = fleet.firefighter.service;
  buildServiceVehicle(THREE, scene, kit, { ...fireService, vehicle: 'Reserve ladder engine', color: 0xb94638 },
    obstacles, playerRadius, { x: fireService.bayX + 5.95, z: -1.65, ladder: true });
  buildServiceVehicle(THREE, scene, kit, { ...fireService, vehicle: 'Fire rescue tender',
    width: 2.24, depth: 4.7, height: 2.5, color: 0xec7d47 },
    obstacles, playerRadius, { x: 5.04, z: 8.05 });
  const policeService=fleet.police.service;
  for(const [index,x] of policeParking.centers.entries()){
    buildServiceVehicle(THREE,scene,kit,{...policeService,vehicle:'Parked patrol car '+(index+1)},
      obstacles,playerRadius,{x,z:policeService.front+policeParking.frontOffset,yaw:0});
  }
  const marker = createDispatchMarker(THREE, kit, scene);
  const checkpoint = createMissionCheckpoint(THREE, scene, {name:'Fire response checkpoint'});
  const fire = createFireEffects(THREE, kit, scene);
  const patient = createServicePerson(THREE, kit, scene, 'patient', 'Injured patient').root;
  const stretcher = createStretcher(THREE, kit, scene);
  const medicalCheckpoint = createMissionCheckpoint(THREE, scene, {name:'Paramedic response checkpoint'});
  const medical = createMedicalRescue(THREE, scene, kit, patient, stretcher, reducedMotion);
  const protectWreck = registerActorFootprint(obstacles, 2.05, 4.40, 1.45);
  const suspect = createSuspect(THREE, kit, scene);
  const policeCheckpoint = createMissionCheckpoint(THREE, scene, {name:'Police response checkpoint'});
  const arrestOfficer = createServicePerson(THREE, kit, scene, 'police', 'Arresting officer');
  const arrestWalk = createNpcWalk(arrestOfficer.rig, { strideScale: 0.76 });
  arrestOfficer.root.visible = false;
  const staff = stationStaff(THREE, scene, kit, services, reducedMotion, notify);
  const protectPatient = registerActorFootprint(obstacles, 0.81, 1.84, 1.1);
  const protectSuspect = registerActorFootprint(obstacles, 0.65, 0.57, 1.73);
  const hulls = Object.values(fleet).map(entry => entry.model.ownObstacles[0]);

  let time = 0;
  let viewer = camera?.position;
  let strength = 1, hoseWait = 0;
  let medicalReturn = null;
  let fireCheckpoint = null;
  let policeReturn = null;
  let objective = null;
  let world;
  const mission = createDynamicMissions([
    { id: 'firefighter', title: 'Firefighter: Extinguish Fire', total: 4, points: incidents.firefighter,
      begin({ point }) {
        strength = 1;
        fireCheckpoint = { x: point.roadX, z: point.roadZ };
        checkpoint.show(fireCheckpoint);
        fire.setTarget(point);
        notify('Dispatch: a house is on fire.');
      },
      clear() { hoseWait = 0; fireCheckpoint = null; checkpoint.clear(); fire.clear(); } },
    { id: 'paramedic', title: 'Paramedic: Rescue Crash Victim', total: 2, points: incidents.paramedic,
      begin({ point }) {
        medical.begin(point);
        medicalCheckpoint.show(point.checkpoint);
        protectWreck(medical.wreck);
        protectPatient(patient,-0.78);
        world.collisionGrid.refreshDynamic();
        notify('Dispatch: a car accident. Follow the yellow checkpoint.');
      },
      clear() {
        medical.clear(); medicalCheckpoint.clear(); medicalReturn=null;
        fleet.paramedic.model.setRearDoors(false);
        fleet.paramedic.driving?.setStation(undefined);
        protectWreck(medical.wreck);protectPatient(patient);
      } },
    { id: 'police', title: 'Police: Catch the Suspect', total: 2, points: incidents.police,
      begin({ point }) {
        suspect.begin(point);
        policeCheckpoint.show({x:point.x,z:point.z,y:0.03});
        notify('Dispatch: follow the yellow checkpoint and approach the suspect in the patrol car.');
      },
      clear() {
        suspect.clear(); policeCheckpoint.clear(); arrestOfficer.root.visible = false;
        policeReturn = null;
        fleet.police.driving?.setStation(undefined);
      } },
  ], { random, onFinish(id, allComplete) {
    const { service, model } = fleet[id];
    world.collisionGrid.refreshDynamic();
    marker.clear();
    objective = null;
    playCue(successCue);
    notify(id === 'firefighter' ? 'Fire engine parked. You can exit the cab.' :
      id === 'police' ? 'Patrol car parked. Suspect delivered to the station.' :
      'Ambulance parked. Patient delivered to Hospital.');
    if (allComplete) completeLevel('career-city');
  } });

  const ambulanceRear = () => relative(fleet.paramedic.model, 0, -fleet.paramedic.service.depth / 2 - 0.93);
  function clearBetween(from, to, floor, ignore) {
    const span = distance(from, to);
    for (let sample = 0.22; sample < span; sample += 0.32) {
      const t = sample / span;
      const x = THREE.MathUtils.lerp(from.x, to.x, t), z = THREE.MathUtils.lerp(from.z, to.z, t);
      const y = floor ?? THREE.MathUtils.lerp(from.y, to.y + 0.2, t);
      if (collisionCandidates(world, x, z).some(obstacle =>
        obstacle !== ignore && obstacle.height > y && overlaps(obstacle, x, z))) return false;
    }
    return true;
  }
  const hiddenPrompt = { active: false, label: 'Emergency response in progress' };
  function firePrompt() {
    return mission.active?.id === 'firefighter' ? hiddenPrompt : undefined;
  }
  function policePrompt() {
    return mission.active?.id === 'police' ? hiddenPrompt : undefined;
  }
  function medicalPrompt() {
    return mission.active?.id === 'paramedic' ? hiddenPrompt : undefined;
  }
  function interaction(label, position, radius, active, act) {
    return { label, radius,
      get x() { return position()?.x; }, get z() { return position()?.z; },
      get active() { return active(); }, act,
    };
  }
  const interactions = [...staff.interactions];

  // All automatic response scenes use CORE's clock and actor tracks.
  // The vehicle owns the input lease for the whole call, including return.
  function playResponse(driving,config){
    if(!cinematic.play(config,{guideCamera:driving.guideCinematic}))
      throw new Error('Could not acquire the occupied response vehicle for cinematic.');
    driving.syncCinematic();
  }
  const responseFades={fadeIn:.12,fadeOut:.15};
  const shot=(eye,focus)=>({from:eye,lookFrom:focus});
  function updateFire(){
    const {point,phase}=mission.active,{model,driving}=fleet.firefighter,truck=model.ground.position;
    if(phase==='return'){
      objective={position:fireCheckpoint,hint:'Return the fire engine to the yellow checkpoint inside Bay 01'};
      if(Math.abs(truck.x-fireCheckpoint.x)<.88&&Math.abs(truck.z-fireCheckpoint.z)<1.05&&Math.abs(Math.cos(model.ground.rotation.y))>.93)mission.finish();
      return;
    }
    if(phase!=='respond')return;
    objective={position:fireCheckpoint,hint:'Drive the fire engine into the yellow checkpoint'};
    fire.update(time,strength,null,reducedMotion()||!viewer||distance(viewer,point)>=109);
    if(!driving.active||distance(truck,fireCheckpoint)>1.85)return;
    const mount=relative(model,cannonMount.x,cannonMount.z,cannonMount.y),heading=turn(mount,point);
    const eye=[mount.x-Math.sin(heading)*cannonCamera.cameraBack,truck.y+cannonCamera.eyeHeight,mount.z-Math.cos(heading)*cannonCamera.cameraBack];
    const reach=Math.max(1,distance({x:eye[0],z:eye[2]},point));
    const focus=[point.x,eye[1]-Math.tan(.21)*reach,point.z];
    checkpoint.clear();hoseWait=0;mission.advance('spraying');
    objective={position:fireCheckpoint,hideMarker:true,hint:'Automatically extinguishing the fire'};
    notify('Automatic water cannon activated.');
    let previous=0;
    playResponse(driving,{...responseFades,scenes:[{duration:5.4,camera:shot(eye,focus)}],
      tracks:[{duration:5.4,update(progress,elapsed){
        const dt=elapsed-previous;previous=elapsed;
        const sweep=Math.sin(elapsed*3.4)*(point.facadeSpan??8)*.36;
        const lift=point.floors>1?1.45:.45;
        const aim={x:point.x+(point.sideZ??1)*sweep,z:point.z-(point.sideX??0)*sweep,
          y:point.y+lift*(.50+.50*Math.sin(elapsed*2.1))};
        const muzzle=model.controls.aim(aim);
        strength=1-progress;
        if(strength<=.5&&mission.active.phase==='spraying')mission.advance('suppression');
        hoseWait-=dt;
        if(hoseWait<=0&&strength>0){playCue(hoseCue,muzzle);hoseWait=.32;}
        if(strength>0)fire.update(time,strength,muzzle,reducedMotion(),aim);
      }}],
      onFinish(){
        fire.clear();model.controls.reset();
        fireCheckpoint={x:model.homeX,y:.12,z:model.homeZ-.55};
        checkpoint.show(fireCheckpoint);mission.advance('return');
        objective={position:fireCheckpoint,hint:'Return the fire engine to the yellow checkpoint inside Bay 01'};
        notify('Fire out. Return the engine to Bay 01.');
      }
    });
  }

  function beginArrest() {
    const {model,driving}=fleet.police;
    const car=model.ground.position, target=suspect.root.position;
    const dx=target.x-car.x,dz=target.z-car.z,len=Math.hypot(dx,dz)||1;
    const ux=dx/len,uz=dz/len;
    // Pick a clear standing position just short of the suspect, preferably
    // towards the patrol car. The officer is a separate cinematic actor.
    const blocked=(x,z)=>collisionCandidates(world,x,z).some(o=>
      o.height>0.25 && overlaps(o,x,z));
    let from,to;
    for(const angle of [0,Math.PI/2,-Math.PI/2,Math.PI]){
      const c=Math.cos(angle), sn=Math.sin(angle), vx=ux*c-uz*sn,vz=uz*c+ux*sn;
      const end={x:target.x-vx*0.88,z:target.z-vz*0.88};
      const start={x:target.x-vx*1.75,z:target.z-vz*1.75};
      if(!blocked(end.x,end.z)&&!blocked(start.x,start.z)&&clearBetween(start,end,0.25)){
        from=start;to=end;break;
      }
    }
    if(!from)return false;
    arrestWalk.reset();
    arrestOfficer.root.position.set(from.x,floorHeight(world,from.x,from.z,0.20),from.z);
    arrestOfficer.root.rotation.y=turn(from,target);
    arrestOfficer.root.visible=true;
    suspect.stop(from);
    policeCheckpoint.clear();
    const focus={x:(to.x+target.x)/2,z:(to.z+target.z)/2};
    // Side-on composition, with fallbacks that avoid looking through a wall.
    const candidates=[1,-1].map(side=>({x:focus.x-uz*side*4.6-ux*1.2,z:focus.z+ux*side*4.6-uz*1.2}));
    const eye=candidates.find(p=>clearBetween(p,focus,2.4,model.ownObstacles[0]))??candidates[0];
    const targetPoint={x:target.x,z:target.z};
    const length=reducedMotion()?.6:3.8;
    const {root,rig}=arrestOfficer;
    let previous=0,posed=false;
    mission.advance('arresting');
    objective={position:targetPoint,hideMarker:true,hint:'Suspect is being arrested'};
    notify('Police officer is detaining the suspect.');
    playResponse(driving,{...responseFades,scenes:[{duration:length,camera:shot([eye.x,2.55,eye.z],[focus.x,1.0,focus.z])}],
      tracks:[{duration:length,update(t,elapsed){
        const dt=elapsed-previous;previous=elapsed;
        if(t<.30){
          const k=clamp(t/.30,0,1),x=THREE.MathUtils.lerp(from.x,to.x,k),z=THREE.MathUtils.lerp(from.z,to.z,k);
          const step=Math.hypot(x-root.position.x,z-root.position.z);
          root.position.set(x,floorHeight(world,x,z,.20),z);
          arrestWalk.update(step,dt,{still:reducedMotion()});
        }else{
          root.position.set(to.x,floorHeight(world,to.x,to.z,.20),to.z);
          if(!posed){arrestWalk.reset();posed=true;}
          const joint=rig.joints,reach=Math.sin(clamp((t-.30)/.25,0,1)*Math.PI/2);
          joint.get('rightShoulder').rotation.x=-.60*reach;
          joint.get('rightElbow').rotation.x=-.85*reach;
          joint.get('leftShoulder').rotation.x=-.26*reach;
          joint.get('leftElbow').rotation.x=-.48*reach;
          joint.get('head').rotation.x=.08;
          if(t>=.62)suspect.restrained();
        }
      }}],
      onFinish(){
        suspect.clear();root.visible=false;
        policeReturn={x:model.homeX,y:.12,z:model.homeZ};policeCheckpoint.show(policeReturn);
        mission.advance('return');
        objective={position:policeReturn,hint:'Suspect secured. Drive back to the police garage'};
        notify('Suspect secured. Return the patrol car to the police garage.');playCue(dispatchCue);
      }
    });
    return true;
  }

  function updatePolice(dt) {
    const {model,driving}=fleet.police;
    const car=model.ground.position;
    if(mission.active.phase==='return'){
      objective={position:policeReturn,hint:'Drive the patrol car to the yellow checkpoint inside the police garage'};
      if(driving.active && Math.abs(car.x-policeReturn.x)<0.88 && Math.abs(car.z-policeReturn.z)<1.05 &&
          Math.abs(Math.cos(model.ground.rotation.y))>0.93)mission.finish();
      return;
    }
    if(mission.active.phase==='arresting')return;
    suspect.update(dt,viewer,reducedMotion(),(x,z)=>hulls.some(hull=>overlaps(hull,x,z)));
    const p=suspect.root.position;
    policeCheckpoint.show({x:p.x,z:p.z,y:0.03});
    objective={position:p,hint:'Follow the yellow checkpoint and drive close to the running suspect'};
    // The vehicle hull is intentionally ignored for the visibility check,
    // but walls and other cars still prevent capture through obstacles.
    if(driving.active&&distance(car,p)<=4.4&&clearBetween(car,p,0.7,model.ownObstacles[0]))beginArrest();
  }

  function medicalCamera(focus,yaw,prefer=1){
    const {model}=fleet.paramedic,c=Math.cos(yaw),s=Math.sin(yaw);
    const candidates=[prefer,-prefer].map(side=>({x:focus.x+c*side*4.4+s*1.1,z:focus.z-s*side*4.4+c*1.1}));
    const eye=candidates.find(p=>clearBetween(p,focus,2.5,model.ownObstacles[0]))??candidates[0];
    return shot([eye.x,2.65,eye.z],[focus.x,1.05,focus.z]);
  }
  function updateMedical(){
    const {phase,point}=mission.active,{model,driving}=fleet.paramedic,car=model.ground.position;
    if(phase==='return'){
      objective={position:medicalReturn,hint:'Return the ambulance to the yellow checkpoint inside the Hospital garage'};
      if(driving.active&&Math.abs(car.x-medicalReturn.x)<.88&&Math.abs(car.z-medicalReturn.z)<1.05&&Math.abs(Math.cos(model.ground.rotation.y))>.93)mission.finish();
      return;
    }
    medical.updateSmoke(time,!viewer||distance(viewer,point)>105);
    if(phase!=='respond')return;
    objective={position:point.checkpoint,hint:'Drive the ambulance into the yellow accident checkpoint'};
    if(!driving.active||distance(car,point.checkpoint)>1.85)return;
    const rear=ambulanceRear(),yaw=model.ground.rotation.y;
    const liftDuration=reducedMotion()?.65:4.4,loadDuration=reducedMotion()?.55:2.4;
    medicalCheckpoint.clear();medical.startLift();mission.advance('rescuing');
    objective={position:point,hideMarker:true,hint:'Paramedics are rescuing the patient'};
    notify('Paramedics are lifting the patient onto the stretcher.');
    let loading=false;
    playResponse(driving,{...responseFades,
      scenes:[{duration:liftDuration,camera:medicalCamera(point,point.yaw)},
        {duration:loadDuration,transitionFade:.12,camera:medicalCamera(rear,yaw)}],
      tracks:[{duration:liftDuration,update:medical.pose},
        {start:liftDuration,duration:loadDuration,update(t){
          if(!loading){
            loading=true;medical.startLoad(rear,yaw);model.setRearDoors(true);
            notify('Loading the patient into the ambulance.');
          }
          medical.pose(t);
        }}],
      onFinish(){
        medical.clear();model.setRearDoors(false);
        medicalReturn={x:model.homeX,z:model.homeZ,y:.12};medicalCheckpoint.show(medicalReturn);
        mission.advance('return');objective={position:medicalReturn,hint:'Patient secured. Return to Hospital'};
        notify('Patient secured. Return to the Hospital garage.');playCue(dispatchCue);
      }
    });
  }

  function update(dt, position) {
    viewer = position ?? camera?.position ?? viewer;
    time += dt;
    staff.update(dt, viewer);
    for (const entry of Object.values(fleet)) {
      const { service, model, driving } = entry;
      const current = model.ground.position;
      if (driving.active) {
        if (entry.previous) entry.distanceDriven += distance(entry.previous, current);
        if (!entry.dispatched && entry.distanceDriven >= 1.18 && !mission.active && mission.start(service.id)) {
          entry.dispatched = true;
          playCue(dispatchCue);
        }
        entry.previous = { x: current.x, z: current.z };
        if (mission.active?.id === service.id) {
          entry.sirenWait -= dt;
          if (entry.sirenWait <= 0) {
            playCue(sirenCue, current);
            entry.sirenWait = 1.32;
          }
        }
      } else {
        entry.distanceDriven = 0;
        entry.dispatched = false;
        entry.previous = null;
        entry.sirenWait = 0;
      }
      const response = mission.active?.id === service.id && (!viewer || distance(viewer, current) < 84);
      model.updateLights(response, time, reducedMotion(), driving.active &&
        !((service.id==='police' && mission.active?.phase==='arresting') || (service.id==='paramedic' && mission.active?.phase==='rescuing')));
    }
    switch (mission.active?.id) {
      case 'firefighter': updateFire(dt); break;
      case 'paramedic': updateMedical(dt); break;
      case 'police': updatePolice(dt); break;
    }
    cinematic.update(dt);
    for(const {driving} of Object.values(fleet))driving.syncCinematic();
    if (objective?.hideMarker) marker.clear();
    else if (objective) marker.point(objective.position, time, reducedMotion());
    protectWreck(medical.wreck);
    protectPatient(patient, -0.78);
    protectSuspect(suspect.root);
    world.collisionGrid.refreshDynamic();
  }

  function reset() {
    cinematic.cancel();
    mission.reset();
    time = 0;
    objective = null;
    marker.clear();
    for (const entry of Object.values(fleet)) {
      entry.driving.reset();
      entry.distanceDriven = 0;
      entry.dispatched = false;
      entry.previous = null;
      entry.sirenWait = 0;
    }
    protectWreck(medical.wreck);
    protectPatient(patient);
    protectSuspect(suspect.root);
    world.collisionGrid.refreshDynamic();
  }

  return {
    get busy(){return !!mission.active||Object.values(fleet).some(entry=>entry.driving?.active);},
    connect(visit) {
      world = visit;
      for (const entry of Object.values(fleet)) {
        const { service, model } = entry;
        const canBoard = () => canBoardExternal() && !Object.values(fleet).some(other => other !== entry && other.driving?.active) &&
          (!mission.active || (mission.active.id === service.id &&
            !['rescuing', 'arresting'].includes(mission.active.phase)));
        const traversal = { getVehicleExitHeight: (x, z) => floorHeight(visit, x, z, 0.2) };
        entry.driving = driveServiceVehicle({ THREE, camera, obstacles, traversal, collisionGrid: visit.collisionGrid,
          width: bounds.width, depth: bounds.depth, reducedMotion, playCue, notify,
          ...(service.id === 'firefighter' && { getPrompt: firePrompt }),
          ...(service.id === 'paramedic' && { getPrompt: medicalPrompt }),
          ...(service.id === 'police' && { getPrompt: policePrompt }) }, model, service, canBoard);
        interactions.push(...entry.driving.interactions);
        const callPoint = { x: service.lot.x + 8.2, z: service.lot.z + service.front + 1.9 };
        interactions.push(interaction('Return ' + service.vehicle + ' to garage', () => callPoint, 1.65,
          () => !mission.active && !entry.driving.active && distance(model.ground.position, { x: model.homeX, z: model.homeZ }) > 2,
          () => { model.reset(); visit.collisionGrid.refreshDynamic(); }));
      }
      Object.assign(visit, {
        interactions,
        missionStatus: { missions: mission.rows, get hint() {
          if (!objective || !viewer) return idleHint();
          const { position, hint } = objective;
          const meters = distance(position, viewer);
          if (meters < 5) return hint + '.';
          const direction = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'][(Math.round(turn(viewer, position) / (Math.PI / 4)) + 8) % 8];
          return hint + ' · ' + Math.round(clamp(meters, 5, 999) / 5) * 5 + ' m ' + direction;
        } },
        reset,
        unload() {
          cinematic.dispose();
          mission.reset();
          marker.clear();
          objective = null;
          for (const { driving } of Object.values(fleet)) driving.cancel();
        },
      });
    },
    update,
  };
}
