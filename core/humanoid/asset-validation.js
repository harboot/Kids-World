const identifier = /^[a-z][a-zA-Z0-9-]{0,47}$/;
const color = /^#[0-9a-f]{6}$/i;
const geometryTypes = ['group', 'box', 'sphere', 'cylinder', 'cone', 'capsule', 'torus', 'lathe', 'extrude', 'custom'];
const maxPoints = 64;
const maxDepth = 8;

function requireValue(condition, path, message) {
  if (!condition) throw new Error(`${path}: ${message}`);
}

function record(value, path, keys) {
  requireValue(value !== null && typeof value === 'object' && !Array.isArray(value), path, 'expected an object');
  for (const key of Object.keys(value)) requireValue(keys.includes(key), path, `unknown property "${key}"`);
}

function list(value, path, min, max) {
  requireValue(Array.isArray(value) && value.length >= min && value.length <= max, path, `expected ${min}–${max} entries`);
}

function number(value, path, min, max) {
  requireValue(Number.isFinite(value) && value >= min && value <= max, path, `expected a finite number from ${min} to ${max}`);
}

function vector(value, path, length, min, max) {
  list(value, path, length, length);
  for (const component of value) number(component, path, min, max);
}

function id(value, path) {
  requireValue(typeof value === 'string' && identifier.test(value), path, 'expected an identifier');
}

function versioned(asset, path, keys) {
  record(asset, path, ['version', 'id', 'name', ...keys]);
  requireValue(asset.version === 1, path, 'expected schema version 1');
  id(asset.id, path + '.id');
  requireValue(typeof asset.name === 'string' && asset.name.trim().length > 0 && asset.name.length <= 80,
    path + '.name', 'expected a name of 1–80 characters');
}

function orientation(a, b, c) {
  return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
}

function intersects(a, b, c, d) {
  for (const axis of [0, 1]) {
    if (Math.max(a[axis], b[axis]) < Math.min(c[axis], d[axis]) ||
        Math.max(c[axis], d[axis]) < Math.min(a[axis], b[axis])) return false;
  }
  return orientation(a,b,c)*orientation(a,b,d) <= 0 && orientation(c,d,a)*orientation(c,d,b) <= 0;
}

function outline(points, path) {
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i+1) % points.length];
    requireValue(Math.hypot(b[0]-a[0], b[1]-a[1]) >= .001, path, 'outline contains a short edge');
    requireValue(Math.abs(orientation(points[(i+points.length-1) % points.length], a, b)) >= 1e-8,
      path, 'outline contains a collinear corner');
    area += a[0]*b[1] - b[0]*a[1];
    for (let j = i+2; j < points.length; j++) {
      if (i === 0 && j === points.length-1) continue;
      requireValue(!intersects(a, b, points[j], points[(j+1) % points.length]), path, 'outline intersects itself');
    }
  }
  requireValue(Math.abs(area) >= 1e-6, path, 'outline has no usable area');
}

function custom(dim, path) {
  list(dim.vertices, path + '.vertices', 3, 2048);
  for (const point of dim.vertices) vector(point, path + '.vertices', 3, -2, 2);
  list(dim.faces, path + '.faces', 1, 4096);
  const seen = new Set();
  for (const face of dim.faces) {
    list(face, path + '.faces', 3, 3);
    requireValue(face.every(index => Number.isInteger(index) && index >= 0 && index < dim.vertices.length),
      path, 'face index out of range');
    const key = [...face].sort((a, b) => a-b).join(',');
    requireValue(!seen.has(key), path, 'duplicate face');
    seen.add(key);
    const [a,b,c] = face.map(index => dim.vertices[index]);
    const [ux,uy,uz] = b.map((value, i) => value-a[i]);
    const [vx,vy,vz] = c.map((value, i) => value-a[i]);
    requireValue(Math.hypot(uy*vz-uz*vy, uz*vx-ux*vz, ux*vy-uy*vx) > 1e-8, path, 'degenerate face');
  }
  return dim.faces.length;
}

const dimensionKeys = {
  box: ['width','height','depth'], sphere: ['radius'], cylinder: ['radiusTop','radiusBottom','height'],
  cone: ['radius','height'], capsule: ['radius','length'], torus: ['radius','tube'],
  lathe: ['profile'], extrude: ['outline','depth'], custom: ['vertices','faces'],
};
const triangleBudget = { box: 12, sphere: 224, cylinder: 64, cone: 32, capsule: 300, torus: 256 };

function dimensions(node, path) {
  const dim = node.dimensions;
  const keys = dimensionKeys[node.type];
  record(dim, path, keys);
  for (const key of keys.filter(key => !['profile','outline','vertices','faces'].includes(key))) {
    number(dim[key], path + '.' + key, key.startsWith('radius') && key !== 'radius' ? 0 : .001, 2);
  }
  if (node.type === 'cylinder') {
    requireValue(Math.max(dim.radiusTop, dim.radiusBottom) >= .001, path, 'cylinder needs a nonzero radius');
  }
  if (node.type === 'torus') requireValue(dim.tube < dim.radius, path, 'tube must be smaller than radius');
  if (node.type === 'lathe') {
    list(dim.profile, path + '.profile', 2, maxPoints);
    for (const [i, point] of dim.profile.entries()) {
      vector(point, path + '.profile', 2, -2, 2);
      requireValue(point[0] >= 0, path, 'profile radius must be nonnegative');
      if (i === 0) continue;
      const previous = dim.profile[i-1];
      requireValue(Math.hypot(point[0]-previous[0], point[1]-previous[1]) >= .001, path,
        'profile contains coincident or excessively short consecutive points');
    }
    requireValue(dim.profile.some(point => point[0] >= .001), path, 'profile needs a nonzero radius');
    return 32 * (dim.profile.length-1);
  }
  if (node.type === 'extrude') {
    list(dim.outline, path + '.outline', 3, maxPoints);
    for (const point of dim.outline) vector(point, path + '.outline', 2, -2, 2);
    outline(dim.outline, path);
    return 4 * dim.outline.length - 4;
  }
  if (node.type === 'custom') return custom(dim, path);
  return triangleBudget[node.type];
}

export function inspectGeometry(asset, spec) {
  versioned(asset, 'geometry', ['socket', 'nodes', 'garment', 'gripAnchor', 'headwear']);
  requireValue(spec.sockets.some(socket => socket.id === asset.socket), 'geometry.socket', 'unknown attachment socket');
  const fitted = asset.garment !== undefined;
  const headwear = asset.headwear !== undefined;
  if (headwear) {
    record(asset.headwear,'geometry.headwear',['style','color','trimColor','visorColor','hideHair']);
    requireValue(!fitted && asset.socket==='head','geometry.headwear','fitted headwear requires head socket');
    requireValue(['full_helmet','full_mask','helmet','mask','visor','hood'].includes(asset.headwear.style),'geometry.headwear.style','unknown fitted headwear style');
    for(const key of ['color','trimColor','visorColor']) {
      if(key!=='color' && asset.headwear[key]===undefined) continue;
      requireValue(typeof asset.headwear[key]==='string' && color.test(asset.headwear[key]),'geometry.headwear.'+key,'expected #RRGGBB');
    }
    if(asset.headwear.hideHair!==undefined) requireValue(typeof asset.headwear.hideHair==='boolean','geometry.headwear.hideHair','expected boolean');
  }
  if (fitted) {
    record(asset.garment, 'geometry.garment', ['style', 'color', 'trimColor', 'bottom', 'footwear']);
    requireValue(asset.socket === 'chest', 'geometry.garment', 'fitted tops require the chest socket');
    requireValue(['jacket','winter_jacket','t_shirt','long_sleeve_shirt','sleeveless_vest'].includes(asset.garment.style),
      'geometry.garment.style', 'unknown fitted garment style');
    for (const key of ['color', 'trimColor']) {
      if (key === 'trimColor' && asset.garment[key] === undefined) continue;
      requireValue(typeof asset.garment[key] === 'string' && color.test(asset.garment[key]), 'geometry.garment.' + key, 'expected #RRGGBB');
    }
    for (const [part, styles] of [
      ['bottom', ['trousers','shorts','underwear']],
      ['footwear', ['boots','shoes','sandals','barefoot']],
    ]) {
      const piece = asset.garment[part];
      if (piece === undefined) continue;
      const path = 'geometry.garment.' + part;
      record(piece, path, ['style','color','trimColor']);
      requireValue(styles.includes(piece.style), path + '.style', 'unknown clothing style');
      for (const key of ['color','trimColor']) {
        if (key === 'trimColor' && piece[key] === undefined) continue;
        requireValue(typeof piece[key] === 'string' && color.test(piece[key]), path + '.' + key, 'expected #RRGGBB');
      }
    }
  }
  if (asset.gripAnchor !== undefined) {
    requireValue(!fitted && ['leftHand','rightHand'].includes(asset.socket), 'geometry.gripAnchor', 'only handheld props accept grip anchors');
    vector(asset.gripAnchor, 'geometry.gripAnchor', 3, -.5, .5);
  }
  // Reserve a conservative budget for the procedural garment body and sleeves.
  const fittedNodes = fitted ? 32 + (asset.garment.bottom ? 8 : 0) + (asset.garment.footwear ? 8 : 0) : headwear ? 12 : 0;
  list(asset.nodes, 'geometry.nodes', fitted || headwear ? 0 : 1, 64 - fittedNodes);
  let triangles = fitted ? 4000 + (asset.garment.bottom ? 1500 : 0) + (asset.garment.footwear ? 1500 : 0) : headwear ? 1800 : 0;
  const nodes = new Map();
  for (const [index, node] of asset.nodes.entries()) {
    const path = `geometry.nodes[${index}]`;
    record(node, path, ['id','type','parent','position','rotation','scale','dimensions','color','material']);
    id(node.id, path + '.id');
    requireValue(!nodes.has(node.id), path, 'duplicate node ID');
    requireValue(geometryTypes.includes(node.type), path, 'unknown geometry type');
    if (node.parent !== undefined) id(node.parent, path + '.parent');
    if (node.position !== undefined) vector(node.position, path + '.position', 3, -2, 2);
    if (node.rotation !== undefined) vector(node.rotation, path + '.rotation', 3, -Math.PI*2, Math.PI*2);
    if (node.scale !== undefined) vector(node.scale, path + '.scale', 3, .01, 4);
    nodes.set(node.id, node);
    if (node.type === 'group') {
      requireValue(node.dimensions === undefined && node.color === undefined && node.material === undefined,
        path, 'groups only accept transforms');
      continue;
    }
    if (node.color !== undefined) requireValue(typeof node.color === 'string' && color.test(node.color), path, 'expected #RRGGBB');
    if (node.material !== undefined) {
      record(node.material, path + '.material', ['roughness','metalness']);
      for (const [key, value] of Object.entries(node.material)) number(value, path + '.material.' + key, 0, 1);
    }
    triangles += dimensions(node, path + '.dimensions');
    requireValue(triangles <= 12000, path, 'triangle budget exceeded');
  }
  requireValue(triangles > 0, 'geometry.nodes', 'accessory needs a mesh');
  for (const node of nodes.values()) {
    let parent = node;
    let scale = 1;
    for (let depth = 1; parent; depth++) {
      requireValue(depth <= maxDepth, node.id, 'cyclic or excessively nested group');
      scale *= Math.max(...(parent.scale ?? [1,1,1]));
      requireValue(scale <= 8, node.id, 'combined scale exceeds 8');
      if (parent.parent === undefined) break;
      parent = nodes.get(parent.parent);
      requireValue(parent?.type === 'group', node.id, 'parent must be an existing group');
    }
  }
  return { nodes: nodes.size + fittedNodes, triangles };
}

export function validateGeometry(asset, spec) {
  inspectGeometry(asset, spec);
  return asset;
}

export function validateAnimation(asset, spec) {
  versioned(asset, 'animation', ['duration','speed','loop','repeatCount','interpolation','tracks']);
  number(asset.duration, 'animation.duration', .12, 30);
  if (asset.speed !== undefined) number(asset.speed, 'animation.speed', .25, 3);
  requireValue(typeof asset.loop === 'boolean', 'animation.loop', 'expected a boolean');
  if (asset.repeatCount !== undefined) {
    requireValue(asset.loop && Number.isInteger(asset.repeatCount) && asset.repeatCount >= 1 && asset.repeatCount <= 8,
      'animation.repeatCount', 'expected 1–8 repetitions on a looping clip');
  }
  if (asset.interpolation !== undefined) {
    requireValue(['linear','smooth','step'].includes(asset.interpolation), 'animation.interpolation', 'unknown interpolation');
  }
  list(asset.tracks, 'animation.tracks', 1, spec.joints.length * 2);
  const joints = new Map(spec.joints.map(joint => [joint.id, joint]));
  const seen = new Set();
  for (const [index, track] of asset.tracks.entries()) {
    const path = `animation.tracks[${index}]`;
    record(track, path, ['joint','property','keys']);
    const joint = joints.get(track.joint);
    requireValue(joint, path, 'unknown joint');
    requireValue(['rotation','position'].includes(track.property), path, 'unknown property');
    const key = track.joint + '.' + track.property;
    requireValue(!seen.has(key), path, 'duplicate track');
    seen.add(key);
    const limits = joint[track.property + 'Limits'];
    requireValue(limits?.some(([min,max]) => min !== max), path, 'transformation is locked');
    list(track.keys, path + '.keys', 2, 128);
    let previous = -1;
    for (const frame of track.keys) {
      list(frame, path + '.keys', 4, 4);
      const [time, ...values] = frame;
      number(time, path + '.time', 0, asset.duration);
      requireValue(time > previous, path, 'key times must strictly increase');
      previous = time;
      for (const [axis, [min,max]] of limits.entries()) number(values[axis], path + '.value', min, max);
    }
    requireValue(track.keys[0][0] === 0 && previous === asset.duration, path, 'track must span the full duration');
    if (asset.loop) {
      requireValue(track.keys[0].slice(1).every((value, axis) => value === track.keys.at(-1)[axis+1]),
        path, 'loop endpoints must match');
    }
  }
  return asset;
}
