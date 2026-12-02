import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { planStroll, sampleStroll, strollObstacle } from './stroll-routes.js';
import { createJanitorMop } from './janitor.js';
import { createNpcWalk } from '../../core/humanoid/walk.js';
import { createGalleryHumanoid } from './gallery-humanoid.js';
import { addGroup, SURFACE_GAP } from '../../core/geometry.js';
import { PLAYER_RADIUS } from '../../core/movement.js';

const people = [
  { name: 'Lobby guard', route: 'lobby', x: 3.12, z: 42.5, yaw: -.21, style: 'guard', skin: 0xc4866e, hair: 0x392826 },
  { name: 'Royal Wing guard', route: 'royalGuard', x: -3.05, z: -25.9, yaw: .50, style: 'guard', skin: 0x9c624d, hair: 0x322629 },
  { name: 'Woodland family parent with jacket', route: 'family', x: -19.7, z: 22.71, yaw: -2.55, color: 0x4f7f7a,
    skin: 0xc88767, hair: 0x483333, style: 'coat' },
  { name: 'Woodland family parent with dress', route: 'family', x: -18.55, z: 21.94, yaw: -1.53, color: 0xb0647d,
    skin: 0xa87554, hair: 0x352b30, style: 'dress' },
  { name: 'Woodland family child', route: 'family', x: -20.99, z: 21.77, yaw: -2.82, color: 0xedbb64,
    skin: 0xb77b5b, hair: 0x463338, style: 'child' },
  { name: 'Royal Wing visitor with dress', route: 'royalVisitors', x: -11.94, z: -18.35, yaw: 2.79, color: 0x7484af,
    skin: 0xe5ae90, hair: 0x9d5e3c, style: 'dress' },
  { name: 'Royal Wing visitor with satchel', route: 'royalVisitors', x: -9.86, z: -18.46, yaw: -2.81, color: 0xa16854,
    skin: 0x8f5e4d, hair: 0x3a3032, style: 'coat', satchel: true },
  { name: 'Adventure Wing stroller parent', route: 'stroller', x: 25.85, z: 17.25, yaw: -.53, color: 0x617caf,
    skin: 0xc68365, hair: 0x49323c, style: 'parent' },
];
// Stationary ambient guests occupy the edges of the public paths.
const extraPeople = [
  ['Lobby ticket queue adult', 4.1, 51.6, 1.2, 'coat', 0x927aaf],
  ['Lobby ticket queue child', 3.2, 52.8, 1.0, 'child', 0xe6a85e],
  ['Lobby visitor with dress', -5.2, 53, -.5, 'dress', 0xc98291],
  ['Lobby usher', -11, 43, 1.2, 'staff', 0x76537b],
  ['South promenade visitor', -10, 30, .7, 'coat', 0x72929a],
  ['Woodland visitor with dress', -30, 15, -1.5, 'dress', 0x8ea66c],
  ['Woodland child visitor', -31.2, 16.4, -1.1, 'child', 0xdca05b],
  ['Woodland attendant', -31, -8, 1.4, 'staff', 0x76537b],
  ['Royal Wing visitor', -21, -29, 2.7, 'dress', 0xc68b83],
  ['Royal Wing visitor with jacket', 22, -21, 2.5, 'coat', 0x547d91],
  ['North Adventure guard', 31, -21, -.8, 'guard', 0x38466c],
  ['Adventure Wing visitor', 36, 1, 1.5, 'coat', 0xb27b52],
  ['Adventure Wing child visitor', 30, 20, 1.0, 'child', 0x7ea7bd],
  ['Tiana promenade attendant', 13, 31, -.5, 'staff', 0x76537b],
  ['Gallery janitor', 15, 27, -.8, 'janitor', 0x527c79],
].map(([name,x,z,yaw,style,color],i)=>({name,x,z,yaw,style,color,
  skin: [0xc4866e,0xe5ae90,0x9c624d,0xb77b5b][i%4],
  hair: [0x392826,0x9d5e3c,0x322629][i%3], satchel: style==='coat' && i%2===0 }));

const strolls = {
  lobby: { heading: Math.PI, speed: .66 },
  royalGuard: { heading: Math.PI/2, speed: .70 },
  family: { heading: Math.PI/2, speed: .56 },
  royalVisitors: { heading: Math.PI/2, speed: .60 },
  stroller: { heading: 0, speed: .52 },
};
const vendorLooks = [[0xbc7f60, 0x433139], [0x9a654f, 0x3a2f32], [0xe0a784, 0x975745], [0xc38868, 0x392c30]];

// A rig draws one opaque mesh per moving joint, with clothing and facial colors carried by its vertices.
function assemble(THREE, source, target, material) {
  source.updateMatrixWorld(true);
  const positions = [], normals = [], colors = [], indices = [];
  const position = new THREE.Vector3(), normal = new THREE.Vector3(), normalMatrix = new THREE.Matrix3();
  for (const mesh of source.children) {
    const vertices = mesh.geometry.getAttribute('position');
    const directions = mesh.geometry.getAttribute('normal');
    const { index } = mesh.geometry;
    const { r, g, b } = mesh.material.color;
    const offset = positions.length / 3;
    normalMatrix.getNormalMatrix(mesh.matrixWorld);
    for (let i = 0; i < vertices.count; i++) {
      positions.push(...position.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld).toArray());
      normals.push(...normal.fromBufferAttribute(directions, i).applyNormalMatrix(normalMatrix).toArray());
      colors.push(r, g, b);
    }
    for (let i = 0; i < (index?.count ?? vertices.count); i++) indices.push(offset + (index?.getX(i) ?? i));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  target.add(new THREE.Mesh(geometry, material));
}

function buildPerson(THREE, group, parts, palette, style, color, skinColor, hairColor, satchel, index) {
  const { part, beam, matte } = parts;
  const { navy, boots, linen, gold, ink, white, leather, trim, fabricMesh, skirt, hem } = palette;
  const guard = style === 'guard';
  const dress = style === 'dress';
  const child = style === 'child';
  const parent = style === 'parent';
  const vendor = style === 'vendor';
  const staff = style === 'staff' || style === 'ticket';
  const janitor = style === 'janitor';
  const skin = matte(skinColor);
  const hair = matte(hairColor);
  const clothing = guard ? navy : matte(color);
  const hex=n=>'#'+n.toString(16).padStart(6,'0');
  const model=createGalleryHumanoid(THREE,group,{
    id:'gallery-visitor-'+style,skin:hex(skinColor),top:hex(guard?0x38466c:color),
    bottom:hex(guard||child?0x38466c:0x626478),shoes:'#332e37',
    height:1.82,hip:[0,.766,0],head:[0,(child?1.51:1.574)-.15,.008],
    shoulder:[.235,1.271,.012],upper:.237,fore:.19,thigh:.33,shin:.34,
    legX:.111,sharedArms:true,sharedLegs:true,armThickness:.90,legThickness:.95,
    bottomStyle:dress?'shorts':'trousers',handSize:.92,handPose:janitor?'grip':'relaxed',
    sharedTorso:!dress,sharedHead:true,headSize:child?1.55:1.45,
    face:{preset:child?'round':dress?'oval':guard?'square':'oval',headWidth:child?1.14:1.05,expression:guard?'neutral':'smile'},
    hair:{style:guard||vendor?'buzz_cut':dress?'bun':child?'short':satchel?'side_parted':'short',color:hex(hairColor)}
  });
  const costume=model.costume(undefined,'Visitor local costume');
  const body = new THREE.Group();
  if(dress){
    part(body, 'sphere', clothing, 0, 1.063, 0, .242, .298, .156);
    part(body, 'drum', skin, 0, 1.356, 0, .071, .146, .069);
  }
  if (dress) {
    part(body, skirt, clothing, 0, 0, .002, 1, 1, .76);
    part(body, hem, linen, 0, 0, .002, 1, 1, .76);
    // A thin sash follows the original dress bodice rather than a rounded
    // belt floating outside it. Ordinary trousers use the shared shirt hem.
    part(body, palette.sash, leather, 0, 0, 0, 1, 1, .65);
  } else {
    if (guard) {
      for (const y of [.973, 1.06, 1.15]) part(body, 'sphere', gold, 0, y, .156, .023, .023, .022);
      part(body, 'gem', gold, -.105, 1.192, .143, .049, .058, .030);
      part(body, 'box', leather, .139, .901, .124, .093, .124, .073);
    }
    if (staff || janitor) {
      part(body, 'box', gold, -.105, 1.19, .155, .086, .056, .026);
      part(body, 'box', linen, -.105, 1.19, .176, .062, .028, .012);
    }
    if (vendor) {
      for (const side of [-1, 1]) {
        part(body, 'box', linen, side * .098, 1.141, .145, .036, .255, .035);
      }
      part(body, 'sphere', linen, 0, .966, .143, .158, .242, .054);
      part(body, 'box', trim, 0, .929, .202, .124, .079, .026);
    }
    if (child) {
      for (const side of [-1, 1]) {
        part(body, 'box', trim, side * .095, 1.114, .143, .045, .215, .033);
      }
      part(body, 'box', trim, 0, 1.053, .148 + SURFACE_GAP.detail, .228, .167, .068);
    }
  }


  if (satchel) {
    beam(body, leather, [-.18, 1.27, .117], [.18, .823, .170], .037);
    part(body, 'box', leather, .216, .787, .104, .222, .251, .156).rotation.z = -.16;
    part(body, 'box', trim, .227, .855, .193, .206, .124, .043).rotation.z = -.16;
    part(body, 'gem', gold, .223, .817, .220, .027, .030, .015);
  }
  if(body.children.length)assemble(THREE, body, costume, fabricMesh);
  for(const side of [-1,1])model.named(side>0?'leftHip':'rightHip',group.name+(side<0?' left leg':' right leg'));
  const head=model.named('head',group.name+' head');
  const headDetails=addGroup(THREE,head,'Local head accessories',0,.15,0);
  const face=new THREE.Group();
  const headWidth=child?.219:.189;
  if(dress)for(const side of [-1,1])part(face,'sphere',gold,side*headWidth,-.072,.035,.023,.026,.022);
  if (guard) {
    part(face, 'drum', navy, 0, .184, -.003, .214, .125, .186);
    part(face, 'drum', gold, 0, .138, .003, .219, .036, .189);
    part(face, 'sphere', boots, 0, .116, .118, .204, .032, .126);
    part(face, 'gem', gold, 0, .193, .192, .042, .056, .026);
  } else if (vendor) {
    part(face, 'drum', clothing, 0, .143, -.012, .222, .062, .191);
    part(face, 'sphere', linen, .012, .194, -.025, .235, .095, .192);
    part(face, 'sphere', linen, .017, .139, .117, .174, .027, .125);
  } else if(dress){
    part(face,'sphere',clothing,-.146,.15,.083,.072,.043,.048).rotation.z=.27;
  } else if(child){
    part(face,'sphere',clothing,.15,.15,-.035,.046,.047,.044);
  }
  assemble(THREE,face,headDetails,fabricMesh);

  const arms=[-1,1].map(side=>{
    const {shoulder:arm,elbow,wrist}=model.arm(side,group.name+(side<0?' left arm':' right arm'),'Elbow');
    if(guard)part(arm,'box',gold,0,-.005,0,.136,.041,.125);
    return {arm,elbow,wrist};
  });

  const mopPose=janitor?createJanitorMop(THREE,group,model.rig,parts,palette,assemble):null;
  const walk=createNpcWalk(model.rig,{
    strideScale:dress?.72:parent?.85:1,armSwing:guard?.7:1,
    torsoSway:dress||parent?0:1,initialPhase:index*.37
  });
  return (time, still, phase, distance = 0, vendorNearby = false, dt=0, reset=false) => {
    const glance = still ? 0 : Math.sin(time * .86 + phase);
    const gesture = still ? 0 : Math.sin(time * 1.45 + phase);
    const {weight}=reset?walk.reset():walk.update(distance/group.scale.x,dt,{still});
    const serve = still || !vendor ? 0 : (.35 + .65 * Number(vendorNearby)) * Math.max(0, gesture) ** 2;
    head.rotation.set(child ? -.057 + gesture * .050 : glance * .037, glance * (guard ? .10 : .16),
      child ? .09 + glance * .067 : glance * .037);
    for (const [index, { arm, elbow }] of arms.entries()) {
      const side = index ? 1 : -1;
      const pointing = child && index === 1 && weight < .01;
      const serving = index === 1 ? serve : 0;
      // The shared gait already weights its swing. Add only the remaining
      // idle contribution; keep the stroller's two-handed pushing pose.
      if(parent){
        arm.rotation.set(-1.24,0,0);elbow.rotation.x=-.13;
      }else{
        const idle=1-weight;
        arm.rotation.x+=idle*(pointing?-1.44+gesture*.12:-.11+gesture*.078*side-serving*.62);
        arm.rotation.y=idle*(pointing?-.19:0);
        arm.rotation.z=THREE.MathUtils.lerp(arm.rotation.z,side*(pointing?.23:.12)+serving*.45,idle);
        elbow.rotation.x+=idle*(pointing?-.14+gesture*.14:(guard?-.11:-.21)-serving*.84);
      }
    }
    mopPose?.(time,still);
  };
}

function buildStroller(THREE, group, parts, palette) {
  const { part, beam, batch, matte } = parts;
  const { boots, navy, gold, linen, leather, ink, white, trim, fabricMesh } = palette;
  const fabric = matte(0x558583, { side: THREE.DoubleSide });
  const lining = matte(0x89afb0);
  const blanket = matte(0xe8b977);
  const skin = matte(0xd59476);
  const stroller = addGroup(THREE, group, 'Adventure stroller', 0, 0, 1.12);
  const details = new THREE.Group();
  const wheels = [];

  for (const side of [-1, 1]) {
    const x = side * .329;
    beam(details, navy, [x, .20, -.405], [x, .73, .29], .050);
    beam(details, gold, [x, .15, .423], [x, .81, -.29], .052);
    beam(details, navy, [x, .44, -.29], [x, 1.128, -.668], .054);
    for (const [z, r] of [[-.408, .196], [.437, .139]]) {
      const wheel = addGroup(THREE, stroller, 'Stroller wheel', side * .39, r, z);
      part(wheel, 'drum', boots, 0, 0, 0, r, .092, r).rotation.z = Math.PI / 2;
      part(wheel, 'drum', trim, side * .048, 0, 0, r * .64, .023, r * .64).rotation.z = Math.PI / 2;
      part(wheel, 'drum', gold, side * .063, 0, 0, .031, .022, .031).rotation.z = Math.PI / 2;
      beam(wheel, gold, [side * .064, -.56 * r, 0], [side * .064, .56 * r, 0], .020);
      wheels.push({ wheel, r });
    }
  }
  beam(details, leather, [-.348, 1.128, -.669], [.348, 1.128, -.669], .073);
  beam(details, navy, [-.352, .231, -.407], [.352, .231, -.407], .044);
  part(details, 'sphere', fabric, 0, .626, .037, .386, .181, .542);
  part(details, 'sphere', lining, 0, .725, .066, .339, .123, .465);
  part(details, 'sphere', linen, 0, .786, -.015, .259, .076, .362);

  const hood = [], segments = 12;
  const arch = (x, t) => {
    const width = Math.cos(x);
    return new THREE.Vector3(.392 * Math.sin(x), .716 + .492 * width * Math.cos(t), -.16 - .405 * width * Math.sin(t));
  };
  for (let i = 0; i < segments; i++) {
    const a = -Math.PI / 2 + i * Math.PI / segments;
    const b = a + Math.PI / segments;
    for (let j = 0; j < 8; j++) {
      const t0 = j * Math.PI / 16, t1 = (j + 1) * Math.PI / 16;
      for (const p of [arch(a, t0), arch(b, t0), arch(b, t1), arch(a, t0), arch(b, t1), arch(a, t1)]) {
        hood.push(...p.toArray());
      }
    }
  }
  const canvas = new THREE.BufferGeometry();
  canvas.setAttribute('position', new THREE.Float32BufferAttribute(hood, 3));
  canvas.computeVertexNormals();
  part(details, canvas, fabric, 0, 0, 0, 1, 1, 1);
  const seam = new THREE.CatmullRomCurve3(Array.from({ length: 13 },
    (_, i) => arch(-Math.PI / 2 + i * Math.PI / 12, 0)));
  part(details, new THREE.TubeGeometry(seam, 20, .022, 6, false), linen, 0, 0, 0, 1, 1, 1);

  const baby = addGroup(THREE, stroller, 'Baby in stroller', 0, .756, .094);
  const bundle = new THREE.Group();
  part(bundle, 'sphere', blanket, 0, .032, .139, .240, .103, .257);
  part(bundle, 'sphere', gold, 0, .105, .157, .225, .026, .098);
  part(bundle, 'sphere', linen, 0, .109, -.155, .220, .154, .166);
  part(bundle, 'sphere', skin, 0, .127, -.075, .157, .128, .121).rotation.x = -.24;
  for (const side of [-1, 1]) {
    part(bundle, 'sphere', ink, side * .055, .159, .030, .016, .019, .010);
    part(bundle, 'sphere', white, side * .055 + .005, .166, .041, .006, .006, .004);
    part(bundle, 'sphere', skin, side * .142, .098, -.047, .028, .033, .028);
  }
  part(bundle, 'sphere', linen, 0, .093, .043, .050, .031, .025);
  part(bundle, 'gem', gold, 0, .089, .070, .027, .020, .016);
  assemble(THREE, bundle, baby, fabricMesh);
  batch(details, stroller);
  return {
    pose(time, still, distance) {
      for (const { wheel, r } of wheels) wheel.rotation.x = distance / r;
      baby.rotation.y = still ? 0 : .13 * Math.sin(time * 1.6);
      baby.rotation.z = still ? 0 : .05 * Math.sin(time * 2.2);
    },
  };
}

function occupant(obstacles, radius, offset, moving) {
  const collision = {
    height: 1.89,
    staticCollision: !moving,
    dynamicCollision: moving,
    touches(x, z) { return (x - this.x) ** 2 + (z - this.z) ** 2 < (radius + PLAYER_RADIUS) ** 2; },
  };
  obstacles.push(collision);
  return {
    radius, offset, collision,
    place(x, z, yaw) {
      collision.x = x + Math.sin(yaw) * offset;
      collision.z = z + Math.cos(yaw) * offset;
      collision.left = collision.x - radius;
      collision.right = collision.x + radius;
      collision.front = collision.z - radius;
      collision.back = collision.z + radius;
    },
  };
}

export function buildGalleryPeople({ THREE, parent, parts, obstacles, vendors, ticketOfficer, blocksGround=()=>false }) {
  const { matte } = parts;
  const drape = points => new THREE.LatheGeometry(points.map(point => new THREE.Vector2(...point)), 16);
  const palette = {
    skirt: drape([[.334, .382], [.302, .484], [.240, .646], [.173, .865], [.177, .944]]),
    hem: drape([[.320, .319], [.345, .330], [.334, .382]]),
    sash: drape([[.193,.878],[.197,.880],[.206,.898],[.210,.902],[.205,.902]]),
    fabricMesh: matte(0xffffff, { vertexColors: true }),
    navy: matte(0x38466c), boots: matte(0x332e37), linen: matte(0xf3ddba),
    ink: matte(0x392927), white: matte(0xfff0de), leather: matte(0x734739),
    trim: matte(0x626478), gold: matte(0xc99a59),
  };
  const visitors = addGroup(THREE, parent, 'Gallery visitors and guards');
  const routes = Object.fromEntries(Object.entries(strolls).map(([key, path]) =>
    [key, { ...path, distance: 0, time: 0, members: [], sample: {} }]));
  const staff = vendors.map((vendor, index) => ({
    ...vendor, style: 'vendor', skin: vendorLooks[index][0], hair: vendorLooks[index][1],
  }));
  const guests = [...people, ...extraPeople, ...staff, ticketOfficer].filter(Boolean).map((site, index) => {
    const { name, x, z, yaw, style, color, skin, hair, satchel, route } = site;
    const scale = style === 'child' ? .64 : 1;
    const group = addGroup(THREE, visitors, name, x, 0, z, yaw);
    group.scale.setScalar(scale);
    const bodies = style === 'ticket' ? [] : [occupant(obstacles, style === 'child' ? .42 : .54, 0, Boolean(route))];
    const pose = buildPerson(THREE, group, parts, palette, style, color, skin, hair, satchel, index);
    const stroller = style === 'parent' ? buildStroller(THREE, group, parts, palette) : null;
    if (stroller) bodies.push(occupant(obstacles, .72, 1.12, Boolean(route)));
    const guest = { site, group, pose, stroller, bodies, phase: index * 1.17, stepDistance: 0, distance: 0, pendingDistance: 0, pendingDt: 0, shouldPose: createAnimationDistanceGate() };
    if (route) routes[route].members.push(guest);
    return guest;
  });

  let time = 0;
  function place(guest, x, z, yaw) {
    guest.stepDistance = Math.hypot(x - guest.group.position.x, z - guest.group.position.z);
    guest.distance += guest.stepDistance;
    guest.group.position.set(x, guest.site.y ?? 0, z);
    guest.group.rotation.y = yaw;
    for (const body of guest.bodies) body.place(x, z, yaw);
  }

  function poseAll(still, player, dt=0, reset=false) {
    for (const guest of guests) {
      const { site, pose, phase, stroller, distance, stepDistance } = guest;
      const nearby = site.style === 'vendor' && player && player.y < 3.9 &&
        Math.hypot(player.x - site.x, player.z - site.z) < 5;
      // Keep route and collision updates independent of the visual pose cadence.
      guest.pendingDistance += still ? 0 : stepDistance;
      guest.pendingDt += dt;
      if (!guest.shouldPose(dt, player, guest.group.position, still || reset || nearby)) continue;
      pose(time, still, phase, guest.pendingDistance, nearby, guest.pendingDt, reset);
      guest.pendingDistance = guest.pendingDt = 0;
      stroller?.pose(time, still, distance);
    }
  }

  function reset() {
    time = 0;
    for (const route of Object.values(routes)) route.time = route.distance = 0;
    for (const guest of guests) {
      const { x, z, yaw } = guest.site;
      place(guest, x, z, yaw);
      guest.distance = guest.stepDistance = guest.pendingDistance = guest.pendingDt = 0;
    }
    poseAll(true,undefined,0,true);
  }
  reset();

  // Include stationary NPCs and all scene solids, but not the moving groups'
  // original collision circles: those are updated separately each frame.
  const movingCollisions=new Set(Object.values(routes).flatMap(r=>r.members.flatMap(g=>g.bodies.map(b=>b.collision))));
  const fixed=obstacles.filter(o=>!movingCollisions.has(o));
  function blockedAt(route,dx,dz,yaw,distance){
    return route.members.some(({site,bodies})=>bodies.some(({radius,offset})=>{
      const clearAt=angle=>{
        const x=site.x+dx+Math.sin(angle)*offset,z=site.z+dz+Math.cos(angle)*offset;
        return Math.abs(x)>38||z< -32||z>55||
          strollObstacle(route.fixed,x,z,radius+.10)||blocksGround(x,z,radius+.10,0);
      };
      if(clearAt(yaw))return true;
      // Also validate the gradual change from the original facing direction
      // on the first lap, notably the stroller's forward collision circle.
      if(distance<route.speed*.75){
        const glide=THREE.MathUtils.smoothstep(distance/route.speed,0,.75);
        return clearAt(site.yaw+Math.atan2(Math.sin(yaw-site.yaw),Math.cos(yaw-site.yaw))*glide);
      }
      return false;
    }));
  }
  for(const route of Object.values(routes)){
    // The longest candidate is 12 m; restrict the obstacle scan to nearby
    // geometry once, keeping load-time planning and frame checks lightweight.
    route.fixed=fixed.filter(o=>route.members.some(({site})=>
      !(o.right<site.x-17||o.left>site.x+17||o.back<site.z-17||o.front>site.z+17)));
    route.path=planStroll(route,(x,z,yaw,distance)=>blockedAt(route,x,z,yaw,distance));
    for(const guest of route.members){
      guest.group.userData.strollLength=route.path?.length??0;
      guest.group.userData.strollSpan=route.path?.span??0;
    }
  }

  return {
    update(dt, still, player) {
      for(const guest of guests)guest.stepDistance=0;
      if (!still) {
        time += dt;
        for (const route of Object.values(routes)) {
          if(!route.path)continue;
          const next=route.time+dt,advance=route.speed*dt;
          const distance=route.distance+advance;
          const {x:dx,z:dz,yaw:direction}=sampleStroll(route.path,distance,route.sample);
          const glide=THREE.MathUtils.smoothstep(next,0,.75);
          const changes=route.members.map(guest=>{
            const {x,z,yaw}=guest.site;
            const angle=Math.atan2(Math.sin(direction-yaw),Math.cos(direction-yaw));
            return {guest,x:x+dx,z:z+dz,yaw:yaw+angle*glide};
          });
          const blocked=changes.some(({guest,x,z,yaw})=>guest.bodies.some(({radius,offset})=>{
            const px=x+Math.sin(yaw)*offset,pz=z+Math.cos(yaw)*offset;
            return strollObstacle(route.fixed,px,pz,radius+.10)||blocksGround(px,pz,radius+.10,0)||
              (player?.y<3.9&&Math.hypot(player.x-px,player.z-pz)<radius+PLAYER_RADIUS+.13);
          }));
          if (!blocked){route.time=next;route.distance=distance;}
          for (const { guest, x, z, yaw } of changes) {
            if (!blocked) place(guest, x, z, yaw);
          }
        }
      }
      poseAll(still, player, dt);
    },
    reset,
  };
}
