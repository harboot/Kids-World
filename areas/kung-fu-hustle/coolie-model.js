import { Euler, Matrix4, Vector3 } from '../../vendor/three.module.min.js';
import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';
import { facets, ring, sweep } from '../../core/humanoid/geometry.js';
import { createProceduralPose } from '../../core/humanoid/pose.js';
import coolieConfig from './coolie-character.json' with { type: 'json' };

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

function vestColor(r, i, palette) {
  if (r >= 3 && [0,1,10,11].includes(i)) return r === 4 ? palette.warm : palette.skin;
  if (i === 2 || i === 9) return 0x858366;
  return i === 5 || i === 6 ? 0x4e533b : palette.rust;
}

function headGeometry(palette) {
  const m = facets();
  const tube = (parts, paint, n) => sweep(m, parts, paint, n);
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
  m.loft(faceRings,(r,i)=>i===3||i===6?palette.innerEar:palette.skin);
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
    detail(mirror([[.049,1.652],[.071,1.655],[.071,1.639],[.049,1.639]]),palette.hair,.020);
    detail(mirror([[.025,1.675],[.104,1.697],[.102,1.682],[.03,1.662]]),palette.hair);
    tube([[[s*.134,1.62,.25],.032,.036],[[s*.151,1.66,.24],.032,.032]],palette.skin,5);
  }
  detail([[-.034,1.535],[0,1.54],[.035,1.535],[0,1.531]],0x693d30);
  m.loft([ring(1.706,.24,.145,.125),ring(1.74,.235,.149,.129)],0xd2c4a2);
  m.loft([ring(1.742,.235,.15,.13),ring(1.81,.215,.145,.125),ring(1.855,.205,.08,.087)],palette.hair);
  // A few irregular dark hair planes avoid a smooth helmet silhouette.
  m.polygon([[-.105,1.79,.309],[-.065,1.848,.28],[.015,1.83,.328],[-.055,1.755,.367]],0x353938,[0,1.8,.2]);
  return m.finish();
}

export function sackGeometry() {
  const m = facets();
  // Pinched ends and a compressed, irregular eight-sided burlap cross-section.
  const outline = [[0,-.48],[.67,-.43],[1,-.15],[.92,.25],[.40,.49],[-.47,.48],[-1,.15],[-.92,-.28]];
  const rings = [[-.68,.22,.20],[-.54,.77,.83],[-.29,1,1],[.28,.97,.92],[.54,.79,.78],[.66,.21,.21]]
    .map(([x,w,h],i)=>outline.map(([z,y])=>[x,y*.36*h+(i%2)*.012,z*.40*w]));
  m.loft(rings,(r,i)=>i===0||i===7?0xaea08a:i===1||i===2?0xd0c3a8:0xe4d4b5);
  // Gathered fabric knot, merged into the same buffer.
  sweep(m,[[[.64,0,0],.046,.045],[[.73,.01,0],.035,.035],[[.79,.035,.015],.06,.044]],0xa89a7d,5);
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
  return { side, sign, shoulder, upperLength: upper.length(), forearmLength: lower.length(),
    shoulderGrip, elbowGrip, palm };
});

function coolieProfile() {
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
  return {
    restPose: 'Relaxed arms and straight legs in bind rest. The porter holds his load using a procedural carry pose.',
    dimensions: {
      thighLength: .40, shinLength: .40,
      upperArmLength: arms[0].upperLength, forearmLength: arms[0].forearmLength,
    },
    joints,
    sockets,
  };
}

// The headband and facial planes and the vertex-painted V-neck define this NPC's original design.
function mountLegacy({ rig, mesh }, joint, name, geometry, material) {
  rig.root.updateMatrixWorld(true);
  const authored = new Matrix4().makeTranslation(0, 0, hipsZ);
  const local = rig.joints.get(joint).matrixWorld.clone().invert().multiply(authored);
  return mesh(joint, geometry.applyMatrix4(local), material, { name });
}

export function createCoolieModel(THREE) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
  const rig = createHumanoidCharacter(coolieConfig, {
    profile: coolieProfile(),
    hooks: {
      material: (role, color) => new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }),
      parts: {
        torso(context) {
          const rings = vestRings();
          const lower = facets(), upper = facets();
          const overlap = rings[2].map(([x,y,z]) => [x*.84, y+.105, chestZ+(z-chestZ)*.84]);
          const paint = (row, face) => vestColor(row, face, context.palette);
          lower.loft([...rings.slice(0, 3), overlap], (r, i) => paint(Math.min(r, 2), i));
          upper.loft(rings.slice(2), (r, i) => paint(r + 2, i), false);
          mountLegacy(context, 'spine', 'Coolie lower vest', lower.finish(), material);
          mountLegacy(context, 'chest', 'Coolie faceted body', upper.finish(), material);
        },
        head(context) {
          mountLegacy(context, 'head', 'Coolie head', headGeometry(context.palette), material);
        },
        hair() {}, // The legacy head already includes the cap and headband.
      },
    },
  });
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
  const back = rig.sockets.get('back');
  const loadTransform = back.matrixWorld.clone().invert().multiply(rig.joints.get('spine').matrixWorld);
  return { rig, pose, loadTransform, holdLoad };
}
