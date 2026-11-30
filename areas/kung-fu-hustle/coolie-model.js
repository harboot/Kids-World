import { Euler, Matrix4, Vector3 } from '../../vendor/three.module.min.js';
import { createHumanoidProfile } from '../../core/humanoid/profile.js';
import { createProceduralPose } from '../../core/humanoid/pose.js';
import { createRig } from '../../core/humanoid/rig.js';

const skin = 0xb77c55, hair = 0x252a2b;
const vest = 0x626548, shorts = 0x99824b, shoes = 0x343632;

function facets(THREE) {
  const positions = [], colors = [];
  const color = new THREE.Color();
  function polygon(points, paint, inside) {
    color.setHex(paint);
    for (let i = 1; i < points.length - 1; i++) {
      const a = new THREE.Vector3(...points[0]);
      const b = new THREE.Vector3(...points[i]);
      const c = new THREE.Vector3(...points[i + 1]);
      const normal = b.clone().sub(a).cross(c.clone().sub(a));
      if (normal.lengthSq() < 1e-12) continue;
      const reverse = inside && normal.dot(a.clone().sub(new THREE.Vector3(...inside))) < 0;
      for (const p of reverse ? [a, c, b] : [a, b, c]) {
        positions.push(p.x, p.y, p.z);
        colors.push(color.r, color.g, color.b);
      }
    }
  }
  function loft(rings, paint, capStart = true) {
    const center = rings.flat().reduce((sum, p) => sum.map((v, i) => v + p[i]), [0, 0, 0])
      .map(v => v / (rings.length * rings[0].length));
    const n = rings[0].length;
    for (let r = 1; r < rings.length; r++) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const tint = typeof paint === 'function' ? paint(r, i) : paint;
        polygon([rings[r - 1][i], rings[r - 1][j], rings[r][j], rings[r][i]], tint, center);
      }
    }
    if (capStart) polygon(rings[0], typeof paint === 'function' ? paint(0, 0) : paint, center);
    polygon(rings.at(-1), typeof paint === 'function' ? paint(rings.length - 1, 0) : paint, center);
  }
  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }
  return { polygon, loft, finish };
}

function sweep(THREE, mesh, sections, paint, count = 6) {
  const axis = new THREE.Vector3(...sections.at(-1)[0]).sub(new THREE.Vector3(...sections[0][0])).normalize();
  const ref = Math.abs(axis.y) > .92 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const across = new THREE.Vector3().crossVectors(ref, axis).normalize();
  const up = new THREE.Vector3().crossVectors(axis, across).normalize();
  mesh.loft(sections.map(([p, w, d]) => Array.from({ length: count }, (_, i) => {
    const a = (i + .5) * Math.PI * 2 / count;
    return new THREE.Vector3(...p).addScaledVector(across, Math.cos(a) * w)
      .addScaledVector(up, Math.sin(a) * d).toArray();
  })), paint);
}

// Eight-sided cross sections retain broad planes across the cheeks, jaw and torso.
function ring(y, z, w, d, nose = 0) {
  return [[0,y,z+d+nose],[w*.72,y,z+d*.84],[w,y,z+d*.18],[w*.76,y,z-d*.82],
    [0,y,z-d],[-w*.76,y,z-d*.82],[-w,y,z+d*.18],[-w*.72,y,z+d*.84]];
}

function vestRings() {
  // A continuous faceted torso with a V-neck boundary and subtle chest relief.
  // The chest and vest share edges; no overlaid triangles can sink into the skin.
  const rings=[
    [.76,-.04,.23,.14,.008,.0],[.95,.015,.225,.15,.012,.0],
    [1.12,.065,.25,.155,.025,.015],[1.25,.105,.285,.17,.071,.036],
    [1.37,.14,.30,.16,.115,.030],[1.46,.17,.17,.11,.095,.006],
  ].map(([y,z,w,d,v,p])=>[
    [0,y,z+d],[v*.55,y,z+d+p],[v,y,z+d*.94],
    [w*.73,y,z+d*.75],[w,y,z+d*.18],[w*.76,y,z-d*.82],
    [0,y,z-d],[-w*.76,y,z-d*.82],[-w,y,z+d*.18],[-w*.73,y,z+d*.75],
    [-v,y,z+d*.94],[-v*.55,y,z+d+p],
  ]);
  return rings;
}

function vestColor(r, i) {
  if (r >= 3 && [0,1,10,11].includes(i)) return r === 4 ? 0xc18a60 : skin;
  if (i === 2 || i === 9) return 0x858366;
  return i === 5 || i === 6 ? 0x4e533b : vest;
}

function headGeometry(THREE) {
  const m = facets(THREE);
  const tube = (parts, paint, n) => sweep(THREE, m, parts, paint, n);
  // Modest jaw, cheek, and nose landmarks integrated into the closed head shell.
  const faceRows=[
    [1.47,.265,.074,.076,0],[1.515,.278,.108,.098,0],
    [1.55,.28,.125,.110,.004],[1.59,.278,.137,.111,.042],
    [1.63,.272,.139,.114,.021],[1.67,.264,.14,.112,.005],
    [1.705,.251,.134,.119,0],[1.77,.235,.12,.11,0],
  ];
  const faceRings=faceRows.map(([y,z,w,d,n])=>[
    [0,y,z+d+n],[w*.32,y,z+d*.96],[w*.74,y,z+d*.82],
    [w,y,z+d*.18],[w*.76,y,z-d*.82],[0,y,z-d],
    [-w*.76,y,z-d*.82],[-w,y,z+d*.18],[-w*.74,y,z+d*.82],[-w*.32,y,z+d*.96],
  ]);
  m.loft(faceRings,(r,i)=>i===3||i===6?0xa96f50:skin);
  function depth(x,y){
    let i=0;while(i<faceRows.length-2&&y>faceRows[i+1][0])i++;
    const t=Math.max(0,Math.min(1,(y-faceRows[i][0])/(faceRows[i+1][0]-faceRows[i][0])));
    const r=faceRings[i].slice(0,4).map((p,j)=>p.map((v,k)=>v+(faceRings[i+1][j][k]-v)*t));
    x=Math.abs(x);
    for(let j=1;j<r.length;j++)if(x<=r[j][0]){
      const f=(x-r[j-1][0])/(r[j][0]-r[j-1][0]);
      return r[j-1][2]+f*(r[j][2]-r[j-1][2]);
    }
    return r.at(-1)[2];
  }
  function detail(points,paint,gap=.012){
    m.polygon(points.map(([x,y])=>[x,y,depth(x,y)+gap]),paint,[0,1.61,.26]);
  }
  for(const s of [-1,1]){
    const mirror=p=>p.map(([x,y])=>[s*x,y]);
    detail(mirror([[.03,1.651],[.098,1.663],[.087,1.640],[.043,1.638]]),0xe1d4b8);
    detail(mirror([[.049,1.652],[.071,1.655],[.071,1.639],[.049,1.639]]),hair,.020);
    detail(mirror([[.025,1.675],[.104,1.697],[.102,1.682],[.03,1.662]]),hair);
    tube([[[s*.134,1.62,.25],.032,.036],[[s*.151,1.66,.24],.032,.032]],skin,5);
  }
  detail([[-.034,1.535],[0,1.54],[.035,1.535],[0,1.531]],0x693d30);
  m.loft([ring(1.706,.24,.145,.125),ring(1.74,.235,.149,.129)],0xd2c4a2);
  m.loft([ring(1.742,.235,.15,.13),ring(1.81,.215,.145,.125),ring(1.855,.205,.08,.087)],hair);
  // A few irregular dark hair planes avoid a smooth helmet silhouette.
  m.polygon([[-.105,1.79,.309],[-.065,1.848,.28],[.015,1.83,.328],[-.055,1.755,.367]],0x353938,[0,1.8,.2]);
  return m.finish();
}

export function sackGeometry(THREE) {
  const m = facets(THREE);
  // Pinched ends and a compressed, irregular eight-sided burlap cross-section.
  const outline = [[0,-.48],[.67,-.43],[1,-.15],[.92,.25],[.40,.49],[-.47,.48],[-1,.15],[-.92,-.28]];
  const rings = [[-.68,.22,.20],[-.54,.77,.83],[-.29,1,1],[.28,.97,.92],[.54,.79,.78],[.66,.21,.21]]
    .map(([x,w,h],i)=>outline.map(([z,y])=>[x,y*.36*h+(i%2)*.012,z*.40*w]));
  m.loft(rings,(r,i)=>i===0||i===7?0xaea08a:i===1||i===2?0xd0c3a8:0xe4d4b5);
  // Gathered fabric knot, merged into the same buffer.
  sweep(THREE,m,[[[.64,0,0],.046,.045],[[.73,.01,0],.035,.035],[[.79,.035,.015],.06,.044]],0xa89a7d,5);
  return m.finish();
}

function legGeometry(THREE, kind) {
  const m=facets(THREE);
  if(kind==='thigh') {
    m.loft([ring(.065,0,.115,.125),ring(-.06,0,.135,.137),
      ring(-.24,0,.125,.124),ring(-.26,0,.121,.121)],shorts);
    m.loft([ring(-.25,0,.091,.095),ring(-.36,.012,.087,.094),
      ring(-.43,.012,.075,.08)],skin);
  } else if(kind==='shin') {
    m.loft([ring(.065,.012,.075,.08),ring(-.065,.005,.09,.09),
      ring(-.16,-.02,.103,.094),ring(-.29,-.008,.07,.068),
      ring(-.415,0,.052,.058)],skin);
  } else {
    m.loft([ring(-.095,.075,.09,.156),ring(-.071,.075,.092,.158)],0x948367);
    m.loft([ring(-.071,.075,.09,.155),ring(-.015,.055,.093,.14),
      ring(.045,-.005,.057,.069)],shoes);
  }
  return m.finish();
}

const hipsY = .91, hipsZ = -.08, hipWidth = .34;
const chestY = 1.12, chestZ = .065;
const neckY = 1.44, neckZ = .19;
const headY = 1.50, headZ = .225;

const arms = [['left', 1], ['right', -1]].map(([side, sign]) => {
  const shoulder = new Vector3(sign*.26, 1.37, .15);
  const elbow = new Vector3(sign*.51, 1.25, .26);
  const wrist = new Vector3(sign*.57, 1.56, .15);
  const upper = elbow.clone().sub(shoulder);
  const lower = wrist.clone().sub(elbow);
  const u = upper.clone().normalize();
  const v = lower.clone().normalize();
  const alignment = u.dot(v);
  const y = u.clone().negate();
  const z = v.clone().addScaledVector(u, -alignment).normalize();
  const basis = new Matrix4().makeBasis(y.clone().cross(z), y, z);
  const shoulderGrip = new Euler().setFromRotationMatrix(basis).toArray().slice(0, 3);
  const elbowGrip = -Math.acos(alignment);
  const wristBasis = basis.multiply(new Matrix4().makeRotationX(elbowGrip));
  const palm = new Vector3(sign*.579, 1.604, .126).sub(wrist).applyMatrix4(wristBasis.invert());
  return { side, sign, shoulder, elbow, wrist, upperLength: upper.length(), forearmLength: lower.length(),
    shoulderGrip, elbowGrip, palm };
});

function createCoolieProfile() {
  const joints = {
    hips: { position: [0, hipsY, hipsZ] },
    spine: { position: [0, 0, 0] },
    chest: { position: [0, chestY-hipsY, chestZ] },
    neck: { position: [0, neckY-chestY, neckZ-chestZ] },
    head: { position: [0, headY-neckY, headZ-neckZ] },
  };
  const sockets = {
    head: { position: [0, .32, -.02] },
    face: { position: [0, .12, .168] },
    chest: { position: [0, .20, .208] },
    back: { position: [0, .26, -.14] },
    waist: { position: [0, 0, .16] },
  };
  for (const { side, sign, shoulder, palm } of arms) {
    joints[side + 'Hip'] = { position: [sign * hipWidth / 2, 0, 0] };
    joints[side + 'Shoulder'] = { position: [shoulder.x, shoulder.y-chestY, shoulder.z-chestZ] };
    sockets[side + 'Hand'] = { position: palm.toArray() };
    sockets[side + 'Foot'] = { position: [0, -.06, .11] };
  }
  return createHumanoidProfile({
    id: 'coolie-porter',
    restPose: 'Relaxed arms and straight legs in bind rest. The porter holds his load using a procedural carry pose.',
    dimensions: {
      height: 1.855, shoulderWidth: .52, hipWidth, thighLength: .40, shinLength: .40, footLength: .316,
      upperArmLength: arms[0].upperLength, forearmLength: arms[0].forearmLength,
    },
    joints,
    sockets,
  });
}

export function createCoolieModel(THREE) {
  const rig = createRig(createCoolieProfile());
  const pose = createProceduralPose(rig, { pelvisLimits: { y: [-.25, 0], z: [-.15, 0] } });
  const grip = arms.map(({ side, shoulderGrip, elbowGrip }) => {
    const shoulder = side + 'Shoulder';
    const rest = rig.joints.get(shoulder).rotation;
    return { shoulder, elbow: side + 'Elbow', elbowGrip,
      offset: [shoulderGrip[0]-rest.x, shoulderGrip[1]-rest.y, shoulderGrip[2]-rest.z] };
  });
  function holdLoad() {
    for (const { shoulder, elbow, elbowGrip, offset } of grip) {
      pose.rotate(shoulder, ...offset);
      pose.rotate(elbow, elbowGrip);
    }
  }
  holdLoad();
  rig.root.updateMatrixWorld(true);

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
  function mesh(joint, name, geometry) {
    const part = new THREE.Mesh(geometry, material);
    part.name = name;
    part.castShadow = true;
    rig.joints.get(joint).add(part);
  }
  // Convert the legacy model coordinates into each joint's carry-pose frame.
  const authoredSpace = new Matrix4().makeTranslation(0, 0, hipsZ);
  const toJoint = new Matrix4();
  function mount(joint, name, geometry) {
    toJoint.copy(rig.joints.get(joint).matrixWorld).invert().multiply(authoredSpace);
    mesh(joint, name, geometry.applyMatrix4(toJoint));
  }

  const rings = vestRings();
  const lower = facets(THREE), upper = facets(THREE);
  // The inner collar stays under the chest while its free edge articulates.
  const overlap = rings[2].map(([x,y,z]) => [x*.84, y+.105, chestZ+(z-chestZ)*.84]);
  lower.loft([...rings.slice(0, 3), overlap], (r, i) => vestColor(Math.min(r, 2), i));
  upper.loft(rings.slice(2), (r, i) => vestColor(r + 2, i), false);
  mount('spine', 'Coolie lower vest', lower.finish());
  mount('chest', 'Coolie faceted body', upper.finish());
  const neck = facets(THREE);
  sweep(THREE, neck, [[[0,1.40,.17],.082,.083],[[0,1.51,.23],.073,.075]], skin, 7);
  mount('neck', 'Coolie neck', neck.finish());
  mount('head', 'Coolie head', headGeometry(THREE));

  const thigh = legGeometry(THREE, 'thigh');
  const shin = legGeometry(THREE, 'shin');
  const shoe = legGeometry(THREE, 'shoe');
  for (const { side, sign, shoulder, elbow, wrist } of arms) {
    const upperArm = facets(THREE), forearm = facets(THREE), hand = facets(THREE);
    sweep(THREE, upperArm, [[shoulder.toArray(),.105,.108],[[sign*.42,1.29,.19],.10,.095],
      [elbow.toArray(),.08,.08]], skin, 7);
    const innerElbow = elbow.clone().lerp(wrist, -.085).toArray();
    sweep(THREE, forearm, [[innerElbow,.062,.062],[elbow.toArray(),.08,.08],[[sign*.57,1.43,.20],.085,.075],
      [wrist.toArray(),.052,.052]], skin, 7);
    sweep(THREE, hand, [[[sign*.57,1.54,.15],.059,.052],[[sign*.58,1.62,.12],.069,.062],
      [[sign*.54,1.67,.08],.048,.044]], skin, 6);
    mount(side+'Shoulder', 'Coolie '+side+' upper arm', upperArm.finish());
    mount(side+'Elbow', 'Coolie '+side+' forearm', forearm.finish());
    mount(side+'Wrist', 'Coolie '+side+' hand', hand.finish());
    mesh(side+'Hip', 'Coolie '+side+' thigh', thigh);
    mesh(side+'Knee', 'Coolie '+side+' shin', shin);
    mesh(side+'Ankle', 'Coolie '+side+' shoe', shoe);
  }
  const back = rig.sockets.get('back');
  // The existing instance transforms were authored relative to the spine pivot.
  const loadTransform = back.matrixWorld.clone().invert().multiply(rig.joints.get('spine').matrixWorld);
  return { rig, pose, material, loadTransform, holdLoad };
}
