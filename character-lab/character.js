import * as THREE from '../vendor/three.module.min.js';
import { createHumanoidProfile } from '../core/humanoid/profile.js';
import { createRig } from './rig.js';

// Closed faceted cross-sections. Each row is [height, half-width, half-depth, depth offset].
function loft(rows, segments = 8) {
  const vertices = [];
  const indices = [];
  for (const [y, width, depth, z = 0] of rows) {
    for (let i = 0; i < segments; i++) {
      const angle = (i + .5) * Math.PI * 2 / segments;
      vertices.push(Math.sin(angle) * width, y, z + Math.cos(angle) * depth);
    }
  }
  const top = (rows.length - 1) * segments;
  for (let i = 0; i < segments; i++) {
    const next = (i + 1) % segments;
    for (let lower = 0; lower < top; lower += segments) {
      const upper = lower + segments;
      indices.push(lower + i, lower + next, upper + i, lower + next, upper + next, upper + i);
    }
    if (i > 0 && i < segments - 1) indices.push(0, i + 1, i, top, top + i, top + i + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createCharacter(spec = createHumanoidProfile()) {
  const rig = createRig(spec);
  const colors = {
    skin: 0xb87852, warm: 0xcc8c65, innerEar: 0x975137, hair: 0x2b2429, hairLight: 0x473238,
    shirt: 0xe9b55b, rust: 0xc25135, rustLight: 0xdb6b48, darkRust: 0x913e31,
    pants: 0x334e5b, seam: 0x4c6570, boot: 0x342e34, sole: 0x292730, cream: 0xffe5b7,
    eyes: 0xfff1d6, iris: 0x47332d, mouth: 0x773b34, gold: 0xffce70,
  };
  const materials = Object.fromEntries(Object.entries(colors).map(([name, color]) => [
    name, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: .84 }),
  ]));
  const sphere = new THREE.SphereGeometry(1, 10, 7);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const geometries = new Map();
  const meshes = [];
  const contacts = [];

  function mesh(joint, geometry, material, position = [0, 0, 0], scale = [1, 1, 1], rotation = [0, 0, 0]) {
    const part = new THREE.Mesh(geometry, materials[material]);
    part.position.fromArray(position);
    part.scale.fromArray(scale);
    part.rotation.set(...rotation);
    part.castShadow = true;
    rig.joints.get(joint).add(part);
    meshes.push(part);
    return part;
  }
  const rounded = (joint, material, position, scale, rotation) => mesh(joint, sphere, material, position, scale, rotation);
  const detail = (joint, material, position, scale, rotation) => mesh(joint, box, material, position, scale, rotation);
  function shaped(joint, key, rows, material, position, segments) {
    if (!geometries.has(key)) geometries.set(key, loft(rows, segments));
    return mesh(joint, geometries.get(key), material, position);
  }

  shaped('hips', 'seat', [[-.105,.143,.081],[-.061,.189,.104],[.02,.181,.112],[.104,.163,.106]], 'pants');
  shaped('hips', 'hem', [[.057,.174,.115],[.104,.176,.116],[.16,.159,.107],[.205,.155,.106]], 'darkRust');
  shaped('spine', 'waist', [[-.053,.167,.113],[.037,.163,.114],[.118,.177,.121],[.212,.189,.119]], 'rust');
  shaped('chest', 'jacket', [[-.085,.179,.117],[-.013,.187,.125],[.094,.218,.133],[.151,.22,.119],[.204,.141,.083],[.226,.083,.073]], 'rust');
  shaped('chest', 'collar', [[.191,.093,.076],[.212,.093,.085],[.241,.077,.075]], 'shirt');
  detail('spine', 'darkRust', [0,.062,.108], [.014,.21,.016]);
  detail('chest', 'darkRust', [0,.066,.117], [.016,.239,.02]);
  detail('chest', 'gold', [.005,.152,.119], [.02,.033,.02], [0,0,-.14]);
  detail('chest', 'rustLight', [.104,.037,.113], [.09,.073,.023], [0,.10,-.07]);
  detail('chest', 'cream', [.106,.067,.128], [.071,.012,.006], [0,.10,-.07]);
  detail('chest', 'shirt', [-.095,.117,.119], [.035,.021,.009], [0,-.10,.12]);

  rounded('neck', 'skin', [0,.019,0], [.067,.106,.066]);
  shaped('head', 'face', [[-.018,.062,.064,.017],[.011,.096,.085,.007],[.056,.116,.105],
    [.105,.123,.109],[.151,.12,.105],[.194,.105,.093],[.221,.072,.067]], 'skin', undefined, 12);
  shaped('head', 'hair', [[.102,.112,.076,-.036],[.151,.126,.112,-.009],[.192,.125,.111,-.006],
    [.229,.103,.096,-.002],[.262,.055,.054,.003],[.268,.027,.027,.006]], 'hair', undefined, 12);
  rounded('head', 'hairLight', [-.043,.207,.079], [.081,.04,.061], [.13,.25,.30]);
  rounded('head', 'hair', [.036,.193,.079], [.094,.035,.058], [.12,-.2,.34]);
  rounded('head', 'warm', [0,.091,.108], [.023,.029,.033], [.24,0,0]);
  rounded('head', 'mouth', [0,.04,.095], [.032,.009,.008]);
  rounded('head', 'warm', [0,.028,.087], [.024,.006,.009]);

  for (const [side, sign] of [['left', 1], ['right', -1]]) {
    rounded('head', 'skin', [sign*.119,.088,-.001], [.029,.041,.029], [0,0,sign*-.2]);
    rounded('head', 'innerEar', [sign*.135,.092,.018], [.011,.021,.008]);
    rounded('head', 'hair', [sign*.112,.146,-.013], [.025,.05,.051], [0,0,sign*.18]);
    rounded('head', 'eyes', [sign*.05,.116,.098], [.025,.014,.013], [0,sign*.18,0]);
    rounded('head', 'iris', [sign*.049,.116,.109], [.011,.012,.007]);
    rounded('head', 'cream', [sign*.048-.003,.12,.115], [.0035,.0035,.002]);
    rounded('head', 'hair', [sign*.05,.143,.101], [.028,.007,.007], [0,sign*.2,sign*-.15]);

    const shoulder = side + 'Shoulder', elbow = side + 'Elbow', wrist = side + 'Wrist';
    const hip = side + 'Hip', knee = side + 'Knee', ankle = side + 'Ankle';
    shaped(shoulder, 'upper sleeve', [[-.31,.056,.063],[-.26,.061,.067],[-.145,.074,.078],
      [-.04,.093,.09],[.019,.082,.076],[.065,.041,.042]], 'rust');
    rounded(elbow, 'rust', [0,-.002,0], [.062,.069,.065]);
    shaped(elbow, 'fore sleeve', [[-.195,.054,.05],[-.148,.059,.061],[-.057,.067,.067],[.036,.055,.059]], 'rust');
    shaped(elbow, 'cuff', [[-.212,.05,.049],[-.197,.056,.054],[-.171,.058,.057]], 'darkRust');
    shaped(elbow, 'arm', [[-.27,.037,.036],[-.229,.041,.039],[-.188,.045,.043]], 'skin');
    rounded(wrist, 'skin', [0,-.045,.004], [.045,.064,.032], [0,0,sign*.08]);
    rounded(wrist, 'warm', [-sign*.035,-.048,.023], [.019,.034,.018], [0,0,sign*-.35]);
    for (let i = 0; i < 4; i++) {
      rounded(wrist, i === 0 ? 'warm' : 'skin',
        [sign*(i*.019-.028),-.096 + Math.abs(i-1)*.006,.014], [.012,.025,.017], [-.35,0,0]);
    }

    shaped(hip, 'thigh', [[-.409,.059,.066],[-.342,.068,.072],[-.19,.085,.088],
      [-.06,.095,.101],[.024,.089,.1],[.077,.072,.085]], 'pants');
    rounded(knee, 'pants', [0,-.008,0], [.063,.073,.065]);
    shaped(knee, 'shin', [[-.374,.048,.052],[-.314,.053,.054],[-.18,.065,.067,-.009],
      [-.079,.071,.069],[.032,.057,.061]], 'pants');
    shaped(knee, 'trouser cuff', [[-.383,.054,.056],[-.354,.055,.058],[-.343,.057,.059]], 'seam');
    shaped(ankle, 'boot upper', [[-.087,.069,.122,.058],[-.060,.073,.129,.059],[-.027,.066,.113,.051],
      [.002,.056,.083,.022],[.039,.05,.058,.003]], 'boot', undefined, 10);
    shaped(ankle, 'sole', [[-.106,.067,.124,.059],[-.099,.073,.133,.059],
      [-.078,.074,.132,.059],[-.072,.068,.125,.059]], 'sole', undefined, 10);
    detail(ankle, 'cream', [0,-.011,.099], [.065,.01,.009], [.55,0,-.08]);
    detail(ankle, 'cream', [0,-.024,.121], [.071,.01,.009], [.57,0,.08]);
  }
  // Coarse body contact bounds cover exaggerated poses. Shoes use their actual vertices.
  for (const part of meshes) {
    if (part.parent.name.endsWith('Ankle')) {
      const vertices = part.geometry.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        contacts.push([part, new THREE.Vector3().fromBufferAttribute(vertices, i)]);
      }
      continue;
    }
    part.geometry.computeBoundingBox();
    const { min, max } = part.geometry.boundingBox;
    for (const x of [min.x,max.x]) {
      for (const y of [min.y,max.y]) {
        for (const z of [min.z,max.z]) contacts.push([part, new THREE.Vector3(x,y,z)]);
      }
    }
  }

  return { ...rig, meshes, contacts };
}
