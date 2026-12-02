import { fence, headquarters, helipad, hospital, motorPool, repairTank, supplyDepot, radarControl, generatorSite } from './layout.js';

import { createRoadsidePlacement } from './roads.js';
import { buildFloodlight } from './perimeter.js';

export const maxLocalLights = 4;
export const localActivationScale = .5;
export const localActivationDistance = range => (range + 10) * localActivationScale;
export const starCount = 860;
export const scoutHeadlights = Object.freeze({ offset: 10.5, range: 20, intensity: 110, width: 2.7, length: 8.5 });
const warm = 0xffd597;
const cool = 0xe1f1ff;
const beacon = 0xffe4a8;

// A single cached shadow map, just as in the daytime area. Local lights never cast shadows.
export function setNightEnvironment(THREE, scene, touch) {
  scene.background = new THREE.Color(0x142840);
  scene.fog = new THREE.Fog(0x142840, 65, 145);
  const ambient = new THREE.HemisphereLight(0xa8c8ff, 0x8a92a8, .78);
  ambient.name = 'Night ambient';
  scene.add(ambient);
  const moon = new THREE.DirectionalLight(0xb6d3ff, .74);
  moon.name = 'Moonlight';
  moon.position.set(-40, 92, 46);
  moon.castShadow = true;
  const size = touch ? 512 : 1024;
  moon.shadow.mapSize.set(size, size);
  Object.assign(moon.shadow.camera, { left: -122, right: 122, top: 108, bottom: -108, near: 22, far: 209 });
  moon.shadow.camera.updateProjectionMatrix();
  moon.shadow.normalBias = .07;
  moon.shadow.bias = -.00015;
  scene.add(moon);

  // The gameplay camera clips at 115 units. Keep sky decoration camera-relative
  // at 78 units, drawn behind the world, rather than moving terrain or changing Core.
  const skyRadius = 78;
  const cameraPosition = new THREE.Vector3();
  const skyPosition = new THREE.Vector3();
  function anchorSky(object, order) {
    object.frustumCulled = false;
    object.renderOrder = order;
    object.raycast = () => {};
    object.material.depthTest = false;
    object.material.depthWrite = false;
    object.updateMatrix();
    object.onBeforeRender = (_renderer, _scene, camera) => {
      cameraPosition.setFromMatrixPosition(camera.matrixWorld);
      skyPosition.copy(object.position).add(cameraPosition);
      object.matrixWorld.copy(object.matrix).setPosition(skyPosition);
    };
    scene.add(object);
  }
  // One textured, fully illuminated disk with subtle lunar maria.
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(3.85, 48),
    new THREE.MeshBasicMaterial({ map: moonTexture(THREE), color: 0xffffff, toneMapped: false, fog: false, side: THREE.DoubleSide }));
  moonDisc.name = 'Full moon';
  const moonDirection = new THREE.Vector3(-.43, .22, -.87).normalize();
  moonDisc.position.copy(moonDirection).multiplyScalar(skyRadius - 1);
  moonDisc.lookAt(0, 0, 0);
  anchorSky(moonDisc, -999);
  let seed = 81019;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const positions = [], colors = [];
  const tint = new THREE.Color(), direction = new THREE.Vector3();
  while (positions.length / 3 < starCount) {
    const azimuth = random() * Math.PI * 2;
    const elevation = Math.asin(.025 + random() * .975);
    direction.set(Math.cos(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.sin(azimuth) * Math.cos(elevation));
    if (direction.dot(moonDirection) > .997) continue;
    positions.push(direction.x * skyRadius, direction.y * skyRadius, direction.z * skyRadius);
    const brightness = .32 + .68 * random() ** 1.8;
    tint.setHex(random() < .12 ? 0xffdfba : 0xd1e2ff).multiplyScalar(brightness);
    colors.push(tint.r, tint.g, tint.b);
  }
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  stars.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const sky = new THREE.Points(stars, new THREE.PointsMaterial({ vertexColors: true, size: 1.8, sizeAttenuation: false, fog: false, toneMapped: false }));
  sky.name = 'Night stars';
  anchorSky(sky, -1000);
  // Keep one Points draw call. Only update its existing color buffer at 12 Hz.
  // Independent deterministic phases prevent synchronized flashing.
  const colorAttribute=stars.getAttribute('color');
  const baseColors=colorAttribute.array.slice();
  colorAttribute.setUsage(THREE.DynamicDrawUsage);
  const phases=new Float32Array(starCount), rates=new Float32Array(starCount), depths=new Float32Array(starCount);
  for(let i=0;i<starCount;i++){
    phases[i]=random()*Math.PI*2;
    rates[i]=.75+random()*1.65;
    depths[i]=.12+random()*.36;
  }
  let lastTick=-1;
  function update(time){
    const tick=Math.floor(Math.max(0,time)*12);
    if(tick===lastTick)return;
    lastTick=tick;
    const t=tick/12,values=colorAttribute.array;
    for(let i=0;i<starCount;i++){
      const factor=tick===0?1:1-depths[i]*(.5+.5*Math.sin(t*rates[i]+phases[i]));
      for(let k=0;k<3;k++)values[i*3+k]=baseColors[i*3+k]*factor;
    }
    colorAttribute.needsUpdate=true;
  }
  update(0);
  return {update};
}

function moonTexture(THREE) {
  const n = 96, data = new Uint8Array(n * n * 4);
  const maria = [[-.38,.26,.25,.34], [.14,.38,.18,.21], [.38,.04,.25,.21],
    [-.12,-.16,.29,.19], [-.51,-.25,.13,.17], [.23,-.42,.16,.12]];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1;
    let shade = 0;
    for (const [cx, cy, rx, ry] of maria) {
      const r = ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2;
      shade += 25 * Math.exp(-r * 1.8);
    }
    const noise = Math.sin(x * 2.13 + y * 3.71) * Math.cos(y * 1.7 - x * .61) * 4;
    const k = (y * n + x) * 4;
    data[k] = 232 - shade + noise;
    data[k + 1] = 239 - shade + noise;
    data[k + 2] = 246 - shade * .85 + noise;
    data[k + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function glowTexture(THREE) {
  const n = 32, pixels = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const r = Math.hypot((i + .5) / n * 2 - 1, (j + .5) / n * 2 - 1);
    const k = (j * n + i) * 4;
    pixels[k] = pixels[k + 1] = pixels[k + 2] = 255;
    pixels[k + 3] = Math.round(255 * Math.max(0, 1 - r) ** 1.5);
  }
  const tex = new THREE.DataTexture(pixels, n, n, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createNightLighting({ kit, moving, props, missions, generator, tank, driving, jeep, jeepDriving }) {
  const { THREE, scene, group, box } = kit;
  const sources = [];
  const pools = [];
  const switchedFixtures = [];
  const place = createRoadsidePlacement(kit);
  function source(x, y, z, { color = warm, range = 12, intensity = 58, radius = 5.2,
    floor = .108, active = () => true, priority = 0, name = 'Area lamp', pool = true, requiresPower = true } = {}) {
    const item = { x, y, z, color, range, intensity, active: () => active() && (!requiresPower || generator.powered), priority, name };
    sources.push(item);
    if (pool) pools.push({ item, radius, floor, active: null });
    return item;
  }
  function fixture(x, y, z, color, name) {
    // Non-colliding wall/marker lamps; physical poles are the existing perimeter fixtures.
    const node = group(name, x, y, z);
    box(node, 0x314357, 0, 0, 0, .36, .24, .22);
    box(node,0x26383e,0,-.015,.13,.25,.14,.045);
    const lit=group(name+' illuminated lens',0,0,0,0,node);
    moving.box(lit,color,0,-.015,.156,.25,.14,.02,[],true);
    return lit;
  }

  // Relocate all existing pole requests off the real asphalt; omit a pole if no safe spot exists.
  for (const request of kit.floodlightRequests ?? []) {
    const site = place(request.x,request.z);
    if (!site) continue;
    const {x,z}=site,{yaw,height}=request;
    const {lit}=buildFloodlight(kit,moving,x,z,yaw,height);
    const item=source(x+Math.sin(yaw)*2.3,height-1.25,z+Math.cos(yaw)*2.3,
      {name:'Perimeter pool',radius:6.8,range:14,intensity:72,requiresPower:false});
    switchedFixtures.push({lit,item});
  }
  for (const [originalX,originalZ,directions] of [
    [2.8,53], [10.7,30,['MOTOR POOL →','REPAIR BAY']], [11.2,15,['HOSPITAL →','SUPPLY DEPOT']],
    [10.8,-9,['FLIGHT LINE','HELIPAD / RADAR']], [-29,-20],[-49,-21],[60,20],[60,-18],[-60,20],[-60,-18],
    [-12,40.2],[-19,30.8],
  ]) {
    const site=place(originalX,originalZ,directions?8:6);
    if(!site)continue;
    const {x,z}=site;
    const pole=group('Night street lamp',x,0,z);
    box(pole,0x435362,0,2.15,0,.13,4.3,.13);
    box(pole,0x354654,0,4.24,.32,.48,.13,.74);
    box(pole,0x303d42,0,4.16,.32,.40,.04,.56);
    const lit=group('Street lamp illuminated lens',0,0,0,0,pole);
    moving.box(lit,warm,0,4.126,.32,.40,.025,.56,[],true);
    kit.solid(pole,0,0,.16,.16,4.3);
    const item=source(x,3.7,z+.32,{radius:5.4,range:12,intensity:66,name:'Street lamp',requiresPower:false});
    switchedFixtures.push({lit,item});
    if(directions)kit.sign(pole,directions[0],0,3.14,.13,1.78,.38,{sub:directions[1]});
  }
  // Raised mast and independent animated pan/tilt assembly. Beam and
  // pool center are derived from the actual lens axis (not separate angles).
  const searchlights=[];
  const searchlightBeamGeometry=new THREE.ConeGeometry(1,1,14,1,true);
  const searchlightBeamMaterial=new THREE.MeshBasicMaterial({
    color:0xffe6ad,transparent:true,opacity:.075,depthWrite:false,
    side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false});
  for(const [i,name] of ['West lookout','Northwest lookout','Northeast lookout','South lookout'].entries()){
    const tower=scene.getObjectByName(name);
    if(!tower)continue;
    const heading=Math.atan2(-tower.position.x,-tower.position.z);
    const mast=group(name+' searchlight mast',0,7.79,0,0,tower);
    box(mast,0x30454c,0,.09,0,.90,.18,.82);
    kit.part(mast,'drum',0x70888a,0,1.02,0,.16,1.92,.16);
    for(const y of [.26,1.65,1.98])kit.part(mast,'drum',0x526b72,0,y,0,.23,.13,.23);
    for(const side of [-1,1]){
      kit.beam(mast,0x526b72,[side*.34,.19,0],[0,.82,0],.075);
      kit.beam(mast,0x526b72,[0,.19,side*.32],[0,.82,0],.075);
    }
    const mount=group(name+' roof searchlight',0,2.07,0,heading,mast);
    moving.box(mount,0x30454c,0,.08,0,.82,.16,.76);
    moving.add(mount,'drum',0x6e8587,0,.24,0,.31,.22,.31);
    const head=group('Searchlight tilted housing',0,.47,0,0,mount);
    moving.add(head,'drum',0x526b72,0,0,0,.32,.74,.32,[Math.PI/2,0,0]);
    moving.add(head,'drum',0x263a43,0,0,.40,.36,.14,.36,[Math.PI/2,0,0]);
    moving.add(head,'drum',0xfff0c4,0,0,.49,.29,.035,.29,[Math.PI/2,0,0],true);
    for(const side of [-1,1])moving.box(mount,0x586d70,side*.39,.40,0,.11,.57,.16);
    const mesh=new THREE.Mesh(searchlightBeamGeometry,searchlightBeamMaterial);
    mesh.name=name+' searchlight beam';mesh.raycast=()=>{};scene.add(mesh);
    const item=source(tower.position.x,2.6,tower.position.z,{
      name:name+' searchlight',color:0xffe6ad,radius:4.2,range:13,intensity:68,priority:2,requiresPower:false});
    searchlights.push({mount,head,mesh,item,heading,phase:i*1.71,rate:.19+i*.012});
  }
  const beamStart=new THREE.Vector3(),beamDirection=new THREE.Vector3(),beamEnd=new THREE.Vector3(),beamAxis=new THREE.Vector3();
  const beamUp=new THREE.Vector3(0,1,0),beamRotation=new THREE.Quaternion();
  let searchlightTick=null;
  function updateSearchlights(time){
    const tick=Math.floor(time*20);
    if(searchlightTick===tick)return;
    searchlightTick=tick;
    for(const {mount,head,mesh,item,heading,phase,rate} of searchlights){
      mount.rotation.y=heading+.67*Math.sin(time*rate+phase);
      head.rotation.x=.43+.065*Math.sin(time*rate*.72+phase);
      head.updateWorldMatrix(true,false);
      beamStart.set(0,0,.54).applyMatrix4(head.matrixWorld);
      beamDirection.set(0,0,1).transformDirection(head.matrixWorld);
      const length=(.12-beamStart.y)/beamDirection.y;
      beamEnd.copy(beamStart).addScaledVector(beamDirection,length);
      beamAxis.copy(beamDirection).negate();
      mesh.position.copy(beamStart).add(beamEnd).multiplyScalar(.5);
      mesh.quaternion.copy(beamRotation.setFromUnitVectors(beamUp,beamAxis));
      mesh.scale.set(length*.15,length,length*.15);
      item.x=beamEnd.x;item.z=beamEnd.z;
    }
  }
  updateSearchlights(0);
  // Persistent interior lights are attached to their building, never selected
  // by player distance or generator state. A small fixed number of shadow-free
  // lights covers rooms instead of allocating one light per ceiling fixture.
  const permanent=[];
  function roomLight(name,x,y,z,color,intensity,range){
    const room=scene.getObjectByName(name);
    if(!room)return;
    const light=new THREE.PointLight(color,intensity,range,2);
    light.name='Always-on interior light / '+name;
    light.castShadow=false;light.position.set(x,y,z);room.add(light);
    permanent.push(light);
  }
  roomLight('Central Headquarters',0,3.65,-4.2,cool,80,14);
  roomLight('Central Headquarters',0,3.65,4.6,cool,80,14);
  roomLight('Field Hospital',0,2.85,-.5,cool,62,12);
  roomLight('Supply Depot',0,3.95,-.4,warm,95,16);
  roomLight('Barracks 01',0,2.60,0,warm,52,11);
  roomLight('Barracks 02',0,2.60,0,warm,52,11);
  roomLight('Generator building',0,2.70,0,warm,38,8);
  roomLight('Robot Maintenance Station',0,3.65,-1.4,cool,65,11);
  roomLight('North Post CCTV room',0,2.30,0,cool,26,6);
  roomLight('Motor Pool Garage',11,4.50,4.3,cool,55,10);
  // The Titan gantry is open-air; one fixture illuminates its work area.
  roomLight('Robot Hangar',0,7.5,3.6,warm,90,14);
  source(generatorSite.x,2.7,generatorSite.z+4.5,{name:'Generator entrance',color:warm,range:8,intensity:55,priority:5,radius:4.8});
  // Bright entrances and work areas. No per-fixture real light allocations.
  for (const [x, z, y, color, name, radius] of [
    [-3.4, fence.south, 3.4, warm, 'South gate', 6],
    [3.4, fence.south, 3.4, warm, 'South gate', 6],
    [headquarters.x, headquarters.z + 12.2, 3.4, warm, 'Headquarters entrance', 7],
    [motorPool.x - 7, motorPool.z + 8, 3.4, warm, 'Motor pool', 6],
    [motorPool.x + 12, motorPool.z + 10, 3.6, warm, 'Repair bay', 6],
    [hospital.x, hospital.z + 7, 2.7, cool, 'Hospital entrance', 6],
    [supplyDepot.x, supplyDepot.z + 9.5, 3.2, warm, 'Supply dock', 6],
    [radarControl.x + 1, radarControl.z + 4.1, 2.6, cool, 'Radar station', 4.5],
    [helipad.x - 7, helipad.z, 2.5, cool, 'Helipad approach', 5.5],
  ]) {
    source(x, y, z, { color, name, radius, range: 13, intensity: 78, priority: 2 });
  }
  const red=0xff3d42, blue=0x409fff;
  const incomplete=id=>!missions.missionStatus.missions.find(m=>m.id===id)?.complete;
  for(const p of props.supplies) {
    const lit=fixture(p.x,1.215,p.z-.65,red,'Medical pickup task marker');
    const item=source(p.x,2.165,p.z,{name:'Objective Medical pickup',radius:1.45,floor:.565,color:red,range:7,intensity:32,priority:6,requiresPower:false,active:()=>p.prop.scale.x>.01});
    switchedFixtures.push({lit,item});
  }
  for(const panel of [...props.security,props.station]) {
    const y=panel.y??0;
    source(panel.x,y+2,panel.z,{name:panel.name+' console',radius:1.8,floor:y+.108,color:blue,range:7,intensity:30,priority:5,requiresPower:false});
  }
  source(repairTank.x-2.66,2.1,repairTank.z-.54,{name:'Tank repair',radius:2.3,priority:5,range:8,intensity:34,color:blue,requiresPower:false,active:()=>incomplete('repair-tank')});
  const receiving=source(props.hospitalDrop.x,2,props.hospitalDrop.z,{name:'Medical receiving',radius:2.5,color:red,priority:6,range:8,intensity:40,requiresPower:false,active:()=>incomplete('supply-delivery')});
  switchedFixtures.push({lit:fixture(props.hospitalDrop.x,1.28,props.hospitalDrop.z-.65,red,'Medical receiving task marker'),item:receiving});
  for(const [label,id] of [['Start Generator','restore-power'],['Wake Soldier','barracks-inspection'],['View CCTV','cctv-monitoring'],['Use Binoculars','night-observation'],['Board Helicopter','helicopter-patrol']]) {
    const point=missions.interactions.find(i=>i.label===label);
    if(!point)continue;
    const floor=Math.max(.108,(point.anchorY??1.32)-1.22);
    source(point.x,floor+1.65,point.z,{name:label+' marker',color:blue,radius:1.35,floor,range:6,intensity:24,priority:7,requiresPower:false,active:()=>incomplete(id)});
  }
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    const x = helipad.x + Math.cos(a) * (helipad.radius + .61), z = helipad.z + Math.sin(a) * (helipad.radius + .61);
    // Existing landing-lamp geometry already glows. Only bake a small, shadow-free halo.
    const item = { x, z, color: warm, active: () => generator.powered };
    pools.push({ item, radius: 1.15, floor: .107, active: null });
  }

  // A fixed set of lights avoids per-frame shader/light-count changes.
  const local = Array.from({ length: maxLocalLights }, (_, i) => {
    const light = new THREE.PointLight(warm, 0, 12, 2);
    light.name = 'Night local light ' + (i + 1);
    light.castShadow = false; scene.add(light); return light;
  });
  const texture = glowTexture(THREE);
  const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: .36, toneMapped: false }), pools.length + 1);
  glow.name = 'Batched night ground illumination'; glow.frustumCulled = false;
  glow.raycast = () => {}; glow.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(glow);
  const transform = new THREE.Object3D(), color = new THREE.Color();
  transform.rotation.x = -Math.PI / 2;
  function writePool(i, x, y, z, rx, rz, yaw, enabled) {
    transform.position.set(x, y, z);
    transform.rotation.set(-Math.PI / 2, 0, yaw, 'YXZ');
    transform.scale.set(enabled ? rx : 0, enabled ? rz : 0, enabled ? 1 : 0);
    transform.updateMatrix();
    glow.setMatrixAt(i, transform.matrix);
  }
  pools.forEach(({ item }, i) => glow.setColorAt(i, color.setHex(item.color)));
  glow.setColorAt(pools.length, color.setHex(0xffe6be));
  const headlamp = { x: 0, y: 2, z: 0, color: 0xffe9c4, range: scoutHeadlights.range, intensity: scoutHeadlights.intensity, name: 'Scout headlights' };
  const candidates = [];
  function update(position,time=0) {
    updateSearchlights(time);
    const px = position?.x ?? 0, py = position?.y ?? 1.68, pz = position?.z ?? 0;
    kit.setBuildingPower(generator.powered);
    let dirty = false;
    for (const {lit,item} of switchedFixtures) lit.scale.setScalar(item.active()?1:0);
    pools.forEach((pool, i) => {
      const enabled = pool.item.active();
      if (pool.active === enabled && pool.x === pool.item.x && pool.z === pool.item.z) return;
      pool.active = enabled;pool.x=pool.item.x;pool.z=pool.item.z;
      writePool(i, pool.item.x, pool.floor, pool.item.z, pool.radius, pool.radius, 0, enabled);
      dirty = true;
    });
    const vehicle = jeepDriving?.active ? jeep : tank;
    const heading = vehicle.ground.rotation.y;
    const x = vehicle.ground.position.x, z = vehicle.ground.position.z;
    const drive = driving.active || Boolean(jeepDriving?.active);
    const gx = x + Math.sin(heading) * scoutHeadlights.offset, gz = z + Math.cos(heading) * scoutHeadlights.offset;
    // Headlamp ground wash travels with the scout; pool slot reserved while driving.
    writePool(pools.length, gx, .109, gz, scoutHeadlights.width, scoutHeadlights.length, heading, drive);
    glow.instanceMatrix.needsUpdate = dirty || drive || glow.userData.wasDriving !== drive;
    glow.userData.wasDriving = drive;
    candidates.length = 0;
    for (const item of sources) {
      if (!item.active()) continue;
      const distance = Math.hypot(px - item.x, py - item.y, pz - item.z);
      if (distance > localActivationDistance(item.range)) continue;
      item.score = distance - item.priority;
      candidates.push(item);
    }
    candidates.sort((a, b) => a.score - b.score);
    if (drive) {
      headlamp.x = gx; headlamp.z = gz;
      candidates.unshift(headlamp);
    }
    local.forEach((light, i) => {
      const item = candidates[i];
      if (!item) { light.intensity = 0; return; }
      light.position.set(item.x, item.y, item.z);
      light.color.setHex(item.color);
      light.distance = item.range;
      light.intensity = item.intensity;
    });
  }
  return { update, local, permanent, glow, sources };
}
