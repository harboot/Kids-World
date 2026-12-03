import * as THREE from '../../vendor/three.module.min.js';
import { createAccessory } from './accessory.js';
import { inspectGeometry } from './asset-validation.js';
import { buildArm, buildFoot, buildHand, buildHips, buildLeg, buildNeck, buildTorso } from './body.js';
import { resolveCharacterConfig, soleDepth } from './character-config.js';
import { loftGeometry } from './geometry.js';
import { buildHair, buildHead } from './head.js';
import { characterPalette } from './materials.js';
import { createHumanoidProfile } from './profile.js';
import { createRig } from './rig.js';

const canonical = createHumanoidProfile();
const base = canonical.dimensions;
const origin = [0,0,0], unit = [1,1,1];
const multiply = (a, b) => a.map((value, axis) => value * b[axis]);
const sides = ['left','right'];

// Continuous forward contour for the body and fitted clothing.
export function femaleChestOffset(y) {
  const samples = [[-.10,0],[-.02,.020],[.04,.049],[.095,.058],[.15,.038],[.205,.004],[.24,0]];
  for(let i=1;i<samples.length;i++){
    if(y<=samples[i][0]){
      const [a,from]=samples[i-1], [b,to]=samples[i];
      return from+(to-from)*Math.max(0,(y-a)/(b-a));
    }
  }
  return 0;
}

function proportions(config, dimensions) {
  const { body, face } = config;
  const height = dimensions.height / base.height;
  const hip = dimensions.hipWidth / base.hipWidth;
  const feet = dimensions.footLength / base.footLength;
  const arm = body.armThickness * height;
  const leg = body.legThickness * height;
  const hand = body.handSize * height;
  const head = body.headSize * height;
  const torso = body.chestDepth * height;
  return {
    hips: [hip,height,torso],
    spine: [body.waistWidth*height,height,torso],
    chest: [body.chestScale*height,height,torso],
    neck: [body.neckThickness*height,height,body.neckThickness*height],
    head: [face.headWidth*head,head,face.headDepth*head],
    shoulder: [arm,dimensions.upperArmLength/base.upperArmLength,arm],
    elbow: [arm,dimensions.forearmLength/base.forearmLength,arm],
    wrist: [hand,hand,hand],
    hip: [leg,dimensions.thighLength/base.thighLength,leg],
    knee: [leg,dimensions.shinLength/base.shinLength,leg],
    ankle: [feet,body.footHeight*height,feet],
  };
}

function characterProfile(config, profile) {
  const { body, clothing } = config;
  const height = body.height / base.height;
  const dimensions = {
    height: body.height, shoulderWidth: body.shoulderWidth, hipWidth: body.hipWidth,
    upperArmLength: base.upperArmLength*body.armLength*height, forearmLength: base.forearmLength*body.armLength*height,
    thighLength: base.thighLength*body.legLength*height, shinLength: base.shinLength*body.legLength*height,
    footLength: base.footLength*body.footSize*height, ...profile.dimensions,
  };
  const size = proportions(config, dimensions);
  const sole = soleDepth[clothing.footwear.style] * size.ankle[1];
  const stance = dimensions.thighLength + dimensions.shinLength + sole;
  const baseStance = (base.thighLength + base.shinLength + soleDepth.boots) * height;
  const hipsY = canonical.joints.find(joint => joint.id === 'hips').position[1] * height + (stance - baseStance);
  const socketRegions = {
    head: 'head', face: 'head', chest: 'chest', back: 'chest', waist: 'hips',
    leftHand: 'wrist', rightHand: 'wrist', leftFoot: 'ankle', rightFoot: 'ankle',
  };
  const sockets = Object.fromEntries(canonical.sockets.map(socket => [
    socket.id, { position: multiply(socket.position, size[socketRegions[socket.id]]) },
  ]));
  return createHumanoidProfile({
    ...profile, id: config.id, dimensions,
    joints: { hips: { position: [0, hipsY, 0] }, ...profile.joints },
    sockets: { ...sockets, ...profile.sockets },
  });
}

export function createHumanoidCharacter(input, { spec, profile = {}, hooks = {} } = {}) {
  const config = resolveCharacterConfig(input);
  const rig = createRig(spec ? structuredClone(spec) : characterProfile(config, profile));
  const size = proportions(config, rig.spec.dimensions);
  const palette = characterPalette(config);
  const meshes = [], contacts = [], accessories = new Map();
  const geometries = new Map(), materials = new Map();
  const ownedGeometry = new Set(), ownedMaterials = new Set();
  let footClearance = 0;

  let accessoryNodes = 0, accessoryTriangles = 0;
  const accessoryIds = new Set();
  for (const { asset } of config.accessories) {
    const { nodes, triangles } = inspectGeometry(asset, rig.spec);
    if (accessoryIds.has(asset.id)) throw new Error(`Duplicate character accessory "${asset.id}".`);
    accessoryIds.add(asset.id);
    accessoryNodes += nodes;
    accessoryTriangles += triangles;
  }
  if (accessoryNodes > 240 || accessoryTriangles > 36000) throw new Error('Character accessories exceed the resource budget.');

  const materialFor = role => {
    if (!Object.hasOwn(palette, role)) throw new Error(`Unknown character material "${role}".`);
    if (!materials.has(role)) {
      const material = hooks.material?.(role, palette[role]) ??
        new THREE.MeshStandardMaterial({ color: palette[role], flatShading: true, roughness: .84 });
      materials.set(role, material);
    }
    return materials.get(role);
  };
  function cachedGeometry(key, build) {
    if (!geometries.has(key)) geometries.set(key, build());
    return geometries.get(key);
  }
  function mount(parent, geometry, material, { name = '', position = origin, scale = unit, rotation = origin } = {}) {
    if (!parent) throw new Error('Unknown humanoid joint or socket.');
    const surface = typeof material === 'string' ? materialFor(material) : material;
    const surfaces = Array.isArray(surface) ? surface : [surface];
    if (!geometry?.isBufferGeometry || !surfaces.length || surfaces.some(item => !item?.isMaterial)) {
      throw new Error('Humanoid meshes require a buffer geometry and material.');
    }
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.name = name;
    mesh.position.fromArray(position);
    mesh.scale.fromArray(scale);
    mesh.rotation.set(...rotation);
    mesh.castShadow = true;
    parent.add(mesh);
    meshes.push(mesh);
    ownedGeometry.add(geometry);
    for (const item of surfaces) ownedMaterials.add(item);
    return mesh;
  }
  const mesh = (joint, geometry, material, options) => mount(rig.joints.get(joint), geometry, material, options);
  function fitted(joint, geometry, material, position = origin, scale = unit, rotation = origin, name = material) {
    const factor = size[joint.replace(/^(left|right)/,'').toLowerCase()];
    return mesh(joint, geometry, material, {
      name, position: multiply(position, factor), scale: multiply(scale, factor), rotation,
    });
  }
  const context = {
    rig, config, palette, mesh,
    shaped(joint, name, rows, material, position, segments = 8) {
      if (joint === 'chest' && (name === 'jacket' || name === 'top')) {
        const deltoidReach = .055 * size.shoulder[0];
        const fit = Math.max(1, (rig.spec.dimensions.shoulderWidth / 2 - deltoidReach) / (.22 * size.chest[0]));
        if (fit > 1) rows = rows.map(([y,x,z,offset=0]) => [y, x * (y > .05 && y < .2 ? fit : 1), z, offset]);
      }
      if (joint === 'chest' && config.body.preset === 'female' &&
          ['top','jacket','winter jacket'].includes(name)) {
        rows = rows.map(([y,x,z,offset=0]) => {
          const forward = femaleChestOffset(y);
          return [y,x,z+forward/2,offset+forward/2];
        });
        segments = Math.max(segments,12);
      }
      const key = JSON.stringify([segments,rows]);
      return fitted(joint, cachedGeometry(key, () => loftGeometry(rows,segments)), material, position, unit, origin, name);
    },
    rounded(joint, material, position, scale, rotation, name) {
      return fitted(joint, cachedGeometry('sphere', () => new THREE.SphereGeometry(1,10,7)),
        material, position, scale, rotation, name);
    },
    detail(joint, material, position, scale, rotation) {
      return fitted(joint, cachedGeometry('box', () => new THREE.BoxGeometry(1,1,1)), material, position, scale, rotation);
    },
  };
  function buildPart(key, fallback, side) {
    const sideKey = side && side + key[0].toUpperCase() + key.slice(1);
    const override = (sideKey && hooks.parts?.[sideKey]) || hooks.parts?.[key];
    const first=meshes.length;
    if (override) override(context, () => fallback(context, side), side);
    else fallback(context, side);
    for(let i=first;i<meshes.length;i++) meshes[i].userData.humanoidPart=key;
  }
  function dispose() {
    rig.root.removeFromParent();
    for (const accessory of accessories.values()) accessory.dispose();
    for (const part of meshes) part.removeFromParent();
    for (const geometry of ownedGeometry) geometry.dispose();
    for (const material of ownedMaterials) material.dispose();
    meshes.length = contacts.length = 0;
    accessories.clear();
    geometries.clear();
    materials.clear();
    ownedGeometry.clear();
    ownedMaterials.clear();
  }

  try {
    buildPart('hips', buildHips);
    buildPart('torso', buildTorso);
    buildPart('neck', buildNeck);
    buildPart('head', buildHead);
    buildPart('hair', buildHair);
    for (const side of sides) {
      buildPart('arm', buildArm, side);
      buildPart('hand', buildHand, side);
      buildPart('leg', buildLeg, side);
      buildPart('foot', buildFoot, side);
    }

    for (const part of meshes) {
      if (part.parent.name.endsWith('Ankle')) {
        part.updateMatrix();
        const vertices = part.geometry.attributes.position;
        const point = new THREE.Vector3();
        for (let i = 0; i < vertices.count; i++) {
          const vertex = new THREE.Vector3().fromBufferAttribute(vertices, i);
          contacts.push([part, vertex]);
          footClearance = Math.max(footClearance, -point.copy(vertex).applyMatrix4(part.matrix).y);
        }
      } else {
        part.geometry.computeBoundingBox();
        const { min, max } = part.geometry.boundingBox;
        for (const x of [min.x,max.x]) {
          for (const y of [min.y,max.y]) {
            for (const z of [min.z,max.z]) contacts.push([part,new THREE.Vector3(x,y,z)]);
          }
        }
      }
    }

    const sole = soleDepth[config.clothing.footwear.style] * size.ankle[1];
    if (!spec && !profile.joints?.hips?.position && Math.abs(footClearance - sole) > 1e-6) {
      const hips = rig.spec.joints.find(joint => joint.id === 'hips');
      hips.position[1] += footClearance - sole;
      rig.joints.get('hips').position.y = hips.position[1];
    }

    const character = { ...rig, config, meshes, contacts, footClearance, accessories, dispose };
    for (const { asset, position = origin, rotation = origin, scale = unit } of config.accessories) {
      const handle = createAccessory(asset, rig);
      handle.root.position.fromArray(position);
      handle.root.rotation.set(...rotation);
      handle.root.scale.fromArray(scale);
      accessories.set(asset.id, handle);
    }
    hooks.accessories?.(character, (socket, geometry, material, options) =>
      mount(rig.sockets.get(socket), geometry, material, options));
    return character;
  } catch (error) {
    dispose();
    throw error;
  }
}
