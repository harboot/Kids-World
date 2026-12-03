import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { createHumanoidCharacter, femaleChestOffset } from '../../core/humanoid/character-builder.js';
import { createNpcWalk } from '../../core/humanoid/walk.js';
import { fireStationDeck } from './fire-station.js';
import { policeStationDeck } from './police-station.js';
import { worldPoint } from './layout.js';
import { curb } from './streets.js';

const profiles = {
  firefighter: ['#bd744e', '#e88738', '#3d4e55', '#372829', 1.82],
  paramedic: ['#8c543d', '#52a895', '#394f5d', '#282126', 1.69],
  police: ['#d59b72', '#345580', '#26374d', '#513229', 1.78],
  inmate: ['#a97150', '#d79a4c', '#b57c42', '#332929', 1.74],
  patient: ['#a97255', '#e5b652', '#577585', '#362d30', 1.67],
  suspect: ['#c58a67', '#94649f', '#565374', '#2f242b', 1.73],
};
const fireCrew = [
  { name: 'Firefighter at dispatch', x: 7.15, z: -2.75, yaw: -0.7, base: curb,
    profile: ['#bd744e', '#e88738', '#3d4e55', '#372829', 1.82] },
  { name: 'Firefighter checking gear', helmet: true, x: -4.0, z: -8.88, yaw: -2.15, base: curb,
    profile: ['#925b43', '#d87938', '#35434b', '#352424', 1.72] },
  { name: 'Firefighter near the pole', helmet: true, x: 5.12, z: -6.06, yaw: 1.05, base: fireStationDeck,
    profile: ['#daaa87', '#e39a4a', '#4c5658', '#76503c', 1.78] },
  { name: 'Firefighter in the locker room', x: -8.6, z: -8.60, yaw: 1.15, base: fireStationDeck, duty: 'chat',
    profile: ['#aa7358', '#d67a31', '#334650', '#3b292c', 1.68] },
  { name: 'Firefighter seated in the locker room', x: -9.29, z: -6.82, yaw: Math.PI, base: fireStationDeck, duty: 'sit',
    profile: ['#e6b895', '#e49d49', '#47545a', '#6f4537', 1.87] },
  { name: 'Firefighter locker conversation 2', helmet: true, x: -7.22, z: -8.43, yaw: -1.36, base: fireStationDeck, duty: 'chat',
    profile: ['#996747', '#dd913d', '#3e505b', '#332a29', 1.76] },
  { name: 'Firefighter locker conversation 3', x: -7.94, z: -9.24, yaw: 0.04, base: fireStationDeck, duty: 'chat',
    profile: ['#c88e69', '#e2a34c', '#3c454d', '#51413b', 1.79] },
];

// Each officer has a defined role and an authored position in the station.
const policeCrew = [
  { name:'Police Officer on duty', x:7.7,z:-4.1,yaw:-0.35,base:curb,duty:'radio' },
  { name:'Female reception officer',x:3.9,z:-0.91,yaw:0,base:curb,duty:'write',female:true,profile:['#c58c69','#345580','#26374d','#543b2d',1.67] },
  { name:'Garage officer',x:-6.0,z:-8.85,yaw:Math.PI,base:curb,duty:'inspect',profile:['#916344','#345580','#26374d','#30282a',1.83] },
  { name:'Cell patrol officer',x:6.1,z:-4.5,yaw:0,base:curb,duty:'patrol',range:0.85,profile:['#d4a17b','#345580','#26374d','#574438',1.76] },
  { name:'Female records officer',x:3.0,z:-7.7,yaw:Math.PI,base:policeStationDeck,duty:'read',female:true,profile:['#9b6548','#345580','#26374d','#312725',1.65] },
  { name:'Meeting officer',x:-7.3,z:-7.04,yaw:Math.PI,base:policeStationDeck,duty:'seatedChat',seat:0.48,profile:['#bf845f','#345580','#26374d','#42312a',1.79] },
  { name:'Female meeting officer',x:-5.9,z:-9.16,yaw:0,base:policeStationDeck,duty:'seatedChat',seat:0.48,female:true,profile:['#e2b28d','#345580','#26374d','#80513b',1.69] },
  { name:'Office computer officer',x:-3.8,z:1.12,yaw:Math.PI,base:policeStationDeck,duty:'typing',seat:0.48,profile:['#bb825f','#345580','#26374d','#3e3028',1.80] },
  { name:'Ground floor female computer officer',x:-1.9,z:-2.64,yaw:Math.PI,base:curb,duty:'typing',seat:0.48,female:true,profile:['#bb865e','#345580','#26374d','#2c2322',1.68] },
  { name:'Ground floor report officer',x:2.2,z:-2.64,yaw:Math.PI,base:curb,duty:'write',seat:0.48,profile:['#a67652','#345580','#26374d','#43352d',1.80] },
  { name:'Holding area guard',x:0.85,z:-5.65,yaw:0,base:curb,duty:'guard',profile:['#d2a078','#345580','#26374d','#45352e',1.84] },
  { name:'Female records desk officer',x:5.4,z:-7.1,yaw:Math.PI,base:policeStationDeck,duty:'write',seat:0.48,female:true,profile:['#d3a27d','#345580','#26374d','#503b32',1.66] },
  { name:'Female west office officer',x:-8.6,z:1.12,yaw:Math.PI,base:policeStationDeck,duty:'typing',seat:0.48,female:true,profile:['#a16e4f','#345580','#26374d','#302624',1.70] },
  { name:'East office officer',x:1.1,z:1.12,yaw:Math.PI,base:policeStationDeck,duty:'typing',seat:0.48,profile:['#bf916b','#345580','#26374d','#39302c',1.77] },
  { name:'Female meeting note taker',x:-4.5,z:-7.04,yaw:Math.PI,base:policeStationDeck,duty:'write',seat:0.48,female:true,profile:['#e2b38c','#345580','#26374d','#70513d',1.72] },
  { name:'Meeting briefing officer',x:-7.3,z:-9.16,yaw:0,base:policeStationDeck,duty:'seatedChat',seat:0.48,profile:['#885c43','#345580','#26374d','#2b2725',1.82] },
  // Sit on the long aisle-facing edge of the bed instead of its middle.
  { name:'Inmate resting in cell one',id:'inmate',x:-1.91,z:-8.81,yaw:Math.PI/2,base:curb,duty:'sit',seat:0.64,feetOnFloor:true },
  { name:'Inmate pacing in cell two',id:'inmate',x:2.80,z:-8.65,yaw:0,base:curb,duty:'patrol',range:0.65,profile:['#d5a078','#d79a4c','#b57c42','#453529',1.76] },
];

export function seatActor(rig, height, seat, feetOnFloor=false) {
  const hips=rig.joints.get('hips'), scale=height/1.82;
  hips.position.y=seat+(feetOnFloor?0.105:0.085)*scale;
  for(const side of ['left','right']){
    const hip=rig.joints.get(side+'Hip'),knee=rig.joints.get(side+'Knee'),ankle=rig.joints.get(side+'Ankle');
    const thigh=Math.abs(knee.position.y), shin=Math.abs(ankle.position.y);
    const drop=hips.position.y+hip.position.y-shin-rig.footClearance;
    const bend=feetOnFloor?Math.acos(Math.max(0,Math.min(1,drop/thigh))):Math.PI/2;
    hip.rotation.x=-bend;
    knee.rotation.x=bend;
    ankle.rotation.x=0;
  }
}

function batchUniform(THREE, rig, head, mode, material) {
  // Keep articulated staff joints so duty poses animate the uniform too.
  const batches = new Map(), originals = new Set(), inks = new Set();
  const local = new THREE.Matrix4(), normals = new THREE.Matrix3();
  const position = new THREE.Vector3(), normal = new THREE.Vector3();
  rig.root.updateWorldMatrix(true, true);
  for (const mesh of rig.meshes) {
    const parent = mode !== 'patient' ? mesh.parent : rig.root;
    if (!batches.has(parent)) batches.set(parent, { positions: [], directions: [], colors: [], indices: [] });
    const { positions, directions, colors, indices } = batches.get(parent);
    local.copy(parent.matrixWorld).invert().multiply(mesh.matrixWorld);
    normals.getNormalMatrix(local);
    const { attributes, index } = mesh.geometry;
    const { r, g, b } = mesh.material.color;
    const start = positions.length / 3;
    for (let i = 0; i < attributes.position.count; i++) {
      position.fromBufferAttribute(attributes.position, i).applyMatrix4(local);
      normal.fromBufferAttribute(attributes.normal, i).applyNormalMatrix(normals);
      positions.push(position.x, position.y, position.z);
      directions.push(normal.x, normal.y, normal.z);
      colors.push(r, g, b);
    }
    for (let i = 0; i < (index?.count ?? attributes.position.count); i++) indices.push(start + (index ? index.getX(i) : i));
    originals.add(mesh.geometry);
    inks.add(mesh.material);
    mesh.removeFromParent();
  }
  for (const [parent, { positions, directions, colors, indices }] of batches) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(directions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    parent.add(new THREE.Mesh(geometry, material));
  }
  for (const geometry of originals) geometry.dispose();
  for (const material of inks) material.dispose();
  rig.meshes.length = 0;
  rig.contacts.length = 0;
}

// Head-local dimensions match the canonical humanoid head profile.
function addFireHelmet(THREE, kit, head, height) {
  const helmet = new THREE.Group();
  helmet.name = 'Fitted firefighter helmet';
  helmet.scale.setScalar(height / 1.82 * 1.12);
  head.add(helmet);
  const shell = new THREE.Mesh(new THREE.LatheGeometry([
    [0, 0.155], [0.126, 0.155], [0.137, 0.175], [0.139, 0.198],
    [0.130, 0.225], [0.109, 0.250], [0.075, 0.269], [0.037, 0.279], [0, 0.282],
  ].map(([r,y]) => new THREE.Vector2(r,y)), 16),
    new THREE.MeshStandardMaterial({ color: 0xe8a62d, flatShading: true, roughness: 0.65 }));
  shell.scale.z = 0.93;
  helmet.add(shell);
  // Broad brim with a longer rear neck shield, leaving the eyes clear.
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 16),
    new THREE.MeshStandardMaterial({ color: 0xf2bd43, flatShading: true, roughness: 0.72 }));
  brim.position.set(0, 0.154, -0.017);
  brim.scale.set(0.163, 0.023, 0.178);
  helmet.add(brim);
  const { part } = kit;
  part(helmet, 'box', 0x403c35, 0, 0.201, 0.126, 0.082, 0.078, 0.025);
  part(helmet, 'box', 0xf4d77d, 0, 0.202, 0.143, 0.058, 0.054, 0.012);
  for (const side of [-1, 1]) {
    part(helmet, 'box', 0xe8e5c7, side * 0.134, 0.189, -0.015, 0.012, 0.029, 0.105);
    part(helmet, 'box', 0x41444a, side * 0.132, 0.123, -0.032, 0.014, 0.064, 0.026);
  }
  kit.batchParts(helmet, [shell, brim]);
}

function addPoliceUniform(THREE, kit, rig, height, female, hairColor) {
  const { part } = kit;
  const k=height/1.82, head=rig.joints.get('head');
  const cap=new THREE.Group();
  cap.name='Fitted police peaked cap';
  cap.scale.setScalar(k*1.12);
  head.add(cap);
  const crown=new THREE.Mesh(new THREE.LatheGeometry([
    [0,0.177],[0.124,0.177],[0.132,0.190],[0.146,0.218],
    [0.156,0.245],[0.148,0.265],[0.11,0.274],[0,0.274],
  ].map(([r,y])=>new THREE.Vector2(r,y)),16),
    new THREE.MeshStandardMaterial({color:0x2e456b,flatShading:true,roughness:0.82}));
  crown.scale.z=0.91;cap.add(crown);
  part(cap,'disc',0x202e43,0,0.185,0,0.258,0.037,0.242);
  // Curved forward visor: a shallow elliptical segment, not a rectangular brim.
  const visorShape=new THREE.Shape();
  visorShape.moveTo(-0.116,0.068);
  visorShape.quadraticCurveTo(-0.14,0.18,0,0.202);
  visorShape.quadraticCurveTo(0.14,0.18,0.116,0.068);
  visorShape.quadraticCurveTo(0,0.105,-0.116,0.068);
  const visor=new THREE.Mesh(new THREE.ExtrudeGeometry(visorShape,{depth:0.018,bevelEnabled:false,curveSegments:8}),
    new THREE.MeshStandardMaterial({color:0x202933,roughness:0.55,flatShading:true}));
  visor.rotation.x=Math.PI/2;visor.position.y=0.178;cap.add(visor);
  part(cap,'box',0xd9bc76,0,0.194,0.124,0.103,0.013,0.017);
  part(cap,'gem',0xeacb83,0,0.230,0.132,0.049,0.063,0.020);
  kit.batchParts(cap,[crown,visor]);
  // Attach insignia and utility equipment to the animated rig's joints.
  const joint=(name)=>rig.joints.get(name);
  const chest=joint('chest'),hips=joint('hips');
  const body=rig.config.body;
  const hipScale=rig.spec.dimensions.hipWidth/0.206/k;
  const patch=(parent,t,x,y,z,w,h,d)=>{
    if(female && parent===chest){
      x*=body.chestScale;w*=body.chestScale;
      z=(z+femaleChestOffset(y))*body.chestDepth;
    }else if(female && parent===hips){
      x*=hipScale;w*=hipScale;z*=body.chestDepth;
    }
    return part(parent,'box',t,x*k,y*k,z*k,w*k,h*k,d*k);
  };
  for(const side of [-1,1]){
    const pocket=patch(chest,0x2c4b73,side*0.106,0.023,0.123,0.105,0.090,0.032);
    pocket.rotation.y=side*0.10;
    patch(chest,0x45678d,side*0.106,0.067,0.139,0.109,0.026,0.021);
    patch(chest,0xcdb478,side*0.106,0.058,0.153,0.015,0.015,0.010);
    const collar=patch(chest,0x203854,side*0.049,0.175,0.106,0.053,0.081,0.024);
    collar.rotation.z=-side*0.40;
  }
  part(chest,'gem',0xe4c479,-0.115*k*(female?body.chestScale:1),0.112*k,
    (female?(0.136+femaleChestOffset(0.112))*body.chestDepth:0.136)*k,0.059*k,0.075*k,0.024*k);
  patch(chest,0xc1c7cc,0.112,0.112,0.137,0.083,0.020,0.015);
  if(female){
    for(let i=0;i<6;i++){
      const y=-0.07+i*0.039;
      const seam=patch(chest,0x243b59,0,y,0.136,0.023,0.041,0.014);
      seam.rotation.x=Math.atan2(femaleChestOffset(y+0.02)-femaleChestOffset(y-0.02),0.04);
    }
  }else patch(chest,0x243b59,0,0.029,0.137,0.025,0.235,0.022);
  for(const y of [-0.05,0.025,0.10])patch(chest,0xb2beca,0,y,0.153,0.014,0.014,0.010);
  for(const side of ['left','right']){
    const shoulder=joint(side+'Shoulder'),dir=side==='left'?1:-1;
    patch(shoulder,0x263d5d,0,0.032,0,0.11,0.026,0.10);
    patch(shoulder,0xdeb96c,0,0.049,0.025,0.074,0.012,0.022);
    patch(shoulder,0x213b60,dir*0.075,-0.087,0,0.023,0.091,0.069);
    patch(shoulder,0xceb879,dir*0.089,-0.087,0,0.010,0.048,0.039);
  }
  const belt=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,16),
    new THREE.MeshStandardMaterial({color:0x252c35,roughness:0.85,flatShading:true}));
  belt.position.set(0,0.103*k,0);belt.scale.set(0.177*k*(female?hipScale:1),0.048*k,0.122*k*(female?body.chestDepth:1));hips.add(belt);
  patch(hips,0xb7c0c4,0,0.102,0.126,0.062,0.043,0.019);
  for(const side of [-1,1]){
    patch(hips,0x252e38,side*0.166,0.037,0.005,0.085,0.15,0.10);
    patch(hips,0x414d59,side*0.166,0.113,0.005,0.088,0.028,0.105);
  }
}

export function createServicePerson(THREE, kit, parent, id, name, profile = profiles[id], { helmet = false, female = false } = {}) {
  const [skin, top, pants, hair, height] = profile;
  const rig = createHumanoidCharacter({
    id: 'career-' + id,
    body: { height, headSize: 1.12, ...(female ? { preset:'female' } : {}) },
    skin: { color: skin },
    hair: { color: hair, style: id === 'firefighter' && helmet ? 'bald' : id === 'police' ? (female ? 'bun' : 'buzz_cut') : id === 'paramedic' ? 'short' : 'side_parted' },
    face: { expression: id === 'suspect' || id === 'inmate' ? 'neutral' : 'smile', ...(female ? { eyeSize:1.08, jawWidth:0.92, chinShape:'round' } : {}) },
    clothing: { top: { style: 'long_sleeve_shirt', color: top, trimColor: top },
      bottom: { style: 'trousers', color: pants }, footwear: { style: 'boots', color: '#343f4a' } },
  }, female && id === 'police' ? { hooks: { parts: {
    // A cap-compatible swept-back hairstyle: cover the exposed back and
    // temples without adding hair above the brim or over the face.
    hair({shaped,rounded}) {
      shaped('head','fitted hair',[
        [.045,.077,.042,-.070],[.082,.109,.059,-.062],
        [.127,.122,.077,-.040],[.164,.123,.100,-.014],
        [.19,.119,.103,-.007],[.222,.092,.084,-.003],
        [.245,.048,.049,0],[.250,.019,.020,0],
      ],'hair',undefined,12);
      for(const side of [-1,1]){
        rounded('head','hair',[side*.112,.125,-.028],[.027,.061,.064],[.12,0,side*.13],'swept temple hair');
        rounded('head','hair',[side*.092,.070,-.071],[.036,.050,.052],[.15,0,side*.15],'nape hair');
        rounded('head','hairLight',[side*.062,.115,-.114],[.032,.055,.021],[.12,0,side*.24],'hair sweep');
      }
      rounded('head','hair',[0,.071,-.139],[.070,.063,.068],[.18,0,0],'low bun');
      rounded('head','hairLight',[0,.090,-.183],[.052,.041,.024],[.12,0,.15],'bun detail');
    }
  } } } : {});
  const root = new THREE.Group();
  root.name = name;
  root.add(rig.root);
  parent.add(root);
  const head = rig.joints.get('head');
  const chest = rig.joints.get('chest');
  batchUniform(THREE, rig, head, id, kit.characterMaterial);
  const { part } = kit;
  if (id === 'firefighter') {
    if (helmet) addFireHelmet(THREE, kit, head, height);
    part(chest, 'box', 0xf2d07a, 0, -0.118, 0.091, 0.28, 0.035, 0.055);
  } else if (id === 'police') {
    addPoliceUniform(THREE, kit, rig, height, female, hair);
  } else if (id === 'inmate') {
    part(chest,'box',0xf3e3c2,0.10,0.075,0.139,0.085,0.038,0.014);
  } else if (id === 'paramedic') {
    part(chest, 'box', 0xf1e9d0, 0.108, 0.031, 0.142, 0.095, 0.07, 0.021);
  }
  return { root, rig, head };
}

export function stationStaff(THREE, scene, kit, services, reducedMotion, notify) {
  const tips = {
    paramedic: 'Drive to the red accident checkpoint. The rescue team will load the patient automatically. Return to the amber Hospital checkpoint.',
  };
  const staff = services.flatMap(service => {
    const { id, title, lot } = service;
    if (id === 'firefighter') return fireCrew.map(crew => {
      const { root, rig, head } = createServicePerson(THREE, kit, scene, id, crew.name, crew.profile, { helmet: crew.helmet === true });
      const [x, z] = worldPoint(lot, crew.x, crew.z);
      root.position.set(x, crew.base, z);
      root.rotation.y = lot.yaw + crew.yaw;
      const duty = crew.duty ?? ['radio', 'inspect', 'patrol'][fireCrew.indexOf(crew)];
      if (duty === 'sit') {
        // Seat top is 0.495 m above the deck. Bend both thighs forward and
        // shins down, adjusting the pelvis instead of sinking the whole rig.
        rig.joints.get('hips').position.y = 0.58;
        for (const side of ['left', 'right']) {
          rig.joints.get(side + 'Hip').rotation.x = -Math.PI / 2;
          rig.joints.get(side + 'Knee').rotation.x = Math.PI / 2;
          rig.joints.get(side + 'Ankle').rotation.x = 0;
        }
      }
      return { root, head, rig, duty, origin: root.position.clone(), yaw: root.rotation.y,
        walk: duty === 'patrol' ? createNpcWalk(rig, { strideScale: 0.72 }) : null,
        pose: createAnimationDistanceGate() };
    });
    if(id==='police')return policeCrew.map(crew=>{
      const kind=crew.id??id, profile=crew.profile??profiles[kind];
      const {root,rig,head}=createServicePerson(THREE,kit,scene,kind,crew.name,profile,{female:crew.female===true});
      const [x,z]=worldPoint(lot,crew.x,crew.z);
      root.position.set(x,crew.base,z);root.rotation.y=lot.yaw+crew.yaw;
      if(crew.seat)seatActor(rig,profile[4],crew.seat,crew.feetOnFloor===true);
      return {root,rig,head,duty:crew.duty,origin:root.position.clone(),yaw:root.rotation.y,range:crew.range,
        walk:crew.duty==='patrol'?createNpcWalk(rig,{strideScale:0.65}):null,pose:createAnimationDistanceGate()};
    });
    const { root, rig, head } = createServicePerson(THREE, kit, scene, id, title + ' on duty');
    const [x, z] = worldPoint(lot, -5.35, -2.25);
    root.position.set(x, curb, z);
    root.rotation.y = lot.yaw - 0.35;
    return { root, head, rig, duty: id === 'police' ? 'radio' : 'read', pose: createAnimationDistanceGate(),
      ...(id === 'paramedic' ? { interaction: { label: 'Ask the ' + title.toLowerCase(), x, z, radius: 1.65, anchorY: 1.54, act: () => notify(tips[id]) } } : {}) };
  });
  // Give stationary workers a visible prop on the articulated hand.
  for (const actor of staff) {
    const joint = actor.rig.joints.get('rightElbow');
    if (actor.duty === 'radio') {
      kit.part(joint, 'box', 0x303e46, 0, -0.23, 0.055, 0.09, 0.16, 0.06);
      kit.part(joint, 'box', 0x303e46, 0.023, -0.14, 0.055, 0.02, 0.09, 0.02);
    } else if (actor.duty === 'write') {
      kit.part(joint,'box',0x35495b,0,-0.26,0.07,0.018,0.16,0.018);
    } else if (actor.duty === 'read') {
      kit.part(joint, 'box', 0x5a5549, 0, -0.25, 0.09, 0.22, 0.28, 0.025);
      kit.part(joint, 'box', 0xf1e8d2, 0, -0.25, 0.107, 0.18, 0.23, 0.012);
    }
    actor.rest = Object.fromEntries(['head','chest','leftShoulder','rightShoulder','leftElbow','rightElbow']
      .map(name => [name, actor.rig.joints.get(name).rotation.clone()]));
    actor.travel = 0;
  }
  let time = 0;
  return {
    interactions: staff.flatMap(entry => entry.interaction ? [entry.interaction] : []),
    update(dt, viewer) {
      time += dt;
      for (const [index, actor] of staff.entries()) {
        const { root, rig, pose, duty, rest, walk } = actor;
        const t = time + index * 1.7, reduced = reducedMotion();
        if (walk) {
          const previousX = root.position.x, previousZ = root.position.z;
          // Short corridor patrol, staying away from the fire-pole opening.
          const offset = reduced ? 0 : Math.sin(t * 0.65) * (actor.range ?? 0.92);
          root.position.x = actor.origin.x;
          root.position.z = actor.origin.z + offset;
          root.rotation.y = reduced ? actor.yaw : (Math.cos(t * 0.65) >= 0 ? 0 : Math.PI);
          actor.travel += Math.hypot(root.position.x - previousX, root.position.z - previousZ);
        }
        if (!pose(dt, viewer, root.position)) continue;
        if (walk) {
          walk.update(actor.travel, dt, { still: reduced });
          actor.travel = 0;
          continue;
        }
        const wave = reduced ? 0 : Math.sin(t * 2.3);
        const slow = reduced ? 0 : Math.sin(t * 0.95);
        const set = (name, x = 0, y = 0, z = 0) => {
          const base = rest[name];
          rig.joints.get(name).rotation.set(base.x + x, base.y + y, base.z + z);
        };
        set('head', duty === 'read' ? 0.22 + wave * 0.06 : slow * 0.11, slow * 0.18);
        set('chest', duty === 'inspect' ? 0.17 + wave * 0.05 : 0.025 * wave, slow * 0.07);
        if (duty === 'chat' || duty === 'seatedChat') {
          const speaking = reduced ? 0 : Math.max(0, Math.sin(time * 0.85 + index * 2.1));
          set('head', 0.06 + slow * 0.12, wave * 0.16);
          set('chest', 0.025 + speaking * 0.055, slow * 0.075);
          set('rightShoulder', -0.20 - speaking * (0.43 + 0.14 * wave), 0, 0.16 * speaking);
          set('rightElbow', -0.35 - speaking * (0.70 + wave * 0.20));
          set('leftShoulder', -0.15 - speaking * 0.20);
          set('leftElbow', -0.38 - speaking * 0.30);
        } else if (duty === 'guard') {
          set('head',0.035,slow*0.38);
          set('chest',0.015,slow*0.06);
          set('leftShoulder',-0.12,0,-0.12);
          set('rightShoulder',-0.12,0,0.12);
          set('leftElbow',-0.35);
          set('rightElbow',-0.35);
        } else if (duty === 'typing') {
          set('head',0.16+slow*0.05,slow*0.08);
          set('chest',0.14+slow*0.025);
          set('leftShoulder',-0.72+wave*0.035);set('rightShoulder',-0.72-wave*0.035);
          set('leftElbow',-0.75+wave*0.12);set('rightElbow',-0.75-wave*0.12);
        } else if (duty === 'write') {
          set('head',0.24+slow*0.07,0.04);
          set('chest',0.15);
          set('rightShoulder',-0.65+wave*0.10);set('rightElbow',-0.88+wave*0.14);
          set('leftShoulder',-0.45);set('leftElbow',-0.65);
        } else if (duty === 'sit') {
          set('chest', 0.10 + 0.025 * wave);
          set('head', slow * 0.08, slow * 0.22);
          set('leftShoulder', -0.35);
          set('rightShoulder', -0.32 + slow * 0.08);
          set('leftElbow', -0.78);
          set('rightElbow', -0.75 + wave * 0.10);
        } else if (duty === 'radio') {
          set('rightShoulder', -0.52 + slow * 0.09, 0, 0.1);
          set('rightElbow', -1.57 + wave * 0.11);
          set('leftShoulder', wave * 0.12);
        } else if (duty === 'read') {
          set('rightShoulder', -0.65 + wave * 0.08);
          set('rightElbow', -1.05);
          set('leftShoulder', -0.43 + slow * 0.14);
          set('leftElbow', -0.85 + wave * 0.15);
        } else {
          set('rightShoulder', -0.62 + wave * 0.32);
          set('leftShoulder', -0.48 - wave * 0.24);
          set('rightElbow', -0.8 + slow * 0.18);
          set('leftElbow', -0.65 - slow * 0.16);
        }
      }
    },
  };
}

export function createSuspect(THREE, kit, scene) {
  const { root, rig } = createServicePerson(THREE, kit, scene, 'suspect', 'Bank suspect');
  const walk = createNpcWalk(rig, { strideScale: 1.28, armSwing: 1.3 });
  const shouldPose = createAnimationDistanceGate();
  let index, route, distance;
  root.visible = false;
  return {
    root,
    begin(point) {
      route = point.route;
      index = 1;
      distance = 0;
      root.position.set(point.x, curb, point.z);
      root.visible = true;
      walk.reset();
    },
    update(dt, viewer, reducedMotion, blocked) {
      const p = root.position;
      const [x, z] = route[index];
      const dx = x - p.x, dz = z - p.z;
      const remaining = Math.hypot(dx, dz);
      const pace = viewer && Math.hypot(viewer.x - p.x, viewer.z - p.z) < 3.2 ? 1.45 : 3.6;
      let step = Math.min(remaining, dt * pace);
      if (remaining > 0) {
        const nextX = p.x + dx / remaining * step, nextZ = p.z + dz / remaining * step;
        if (blocked(nextX, nextZ)) step = 0;
        else { p.x = nextX; p.z = nextZ; }
        root.rotation.y = Math.atan2(dx, dz);
      }
      if (remaining <= step + 0.001) index = (index + 1) % route.length;
      distance += step;
      if (shouldPose(dt, viewer, p)) {
        walk.update(distance, dt, { still: reducedMotion });
        distance = 0;
      }
    },
    stop(viewer) {
      walk.reset();
      root.rotation.y = Math.atan2(viewer.x - root.position.x, viewer.z - root.position.z);
      for (const [index, side] of ['left', 'right'].entries()) {
        rig.joints.get(side + 'Shoulder').rotation.z = index ? 1.2 : -1.2;
        rig.joints.get(side + 'Elbow').rotation.x = -1.26;
      }
    },
    restrained() {
      // Friendly, nonviolent capture: lower raised hands behind the body.
      for(const side of ['left','right']){
        const shoulder=rig.joints.get(side+'Shoulder'), elbow=rig.joints.get(side+'Elbow');
        shoulder.rotation.set(0.22,0,side==='left'?0.10:-0.10);
        elbow.rotation.x=-0.30;
      }
    },
    clear() { root.visible = false; },
  };
}
