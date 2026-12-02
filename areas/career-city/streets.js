import { SURFACE_GAP } from '../../core/geometry.js';
import { footpaths, roadRoutes, roadHalfWidth, sidewalkWidth, sites, workplaceLots } from './layout.js';

export const curb = 0.12;
const sidewalk = 0xd8d2bb;
const asphalt = 0x505f70;
const paint = 0xfff4d7;
const gold = 0xffc65d;
const pole = 0x30485b;
const greens = [0x468d5d, 0x64a44f, 0x368d6b, 0x8bb653];

export function addTree(city, x, z, size, variant, base = 0) {
  const { part, collide } = city;
  const trunk = size * 0.15;
  const height = size * 0.66;
  part('plane', 0xa49b75, x, base + 1.5 * SURFACE_GAP.detail, z, trunk * 2.1, trunk * 2.1, 1,
    { yaw: Math.PI / 4 });
  part('pole', 0x946047, x, base + height / 2, z, trunk, height, trunk);
  part('crown', greens[variant % greens.length], x, base + size * 0.82, z, size, size * 1.03, size, { yaw: variant });
  part('crown', greens[(variant + 1) % greens.length], x - size * 0.22, base + size * 0.98, z + size * 0.08,
    size * 0.55, size * 0.65, size * 0.53, { yaw: variant });
  collide(x, z, trunk, trunk, base + height);
}

function addLamp({ part, collide }, x, z, yaw) {
  const armX = Math.sin(yaw);
  const armZ = Math.cos(yaw);
  part('pole', pole, x, 2.42, z, 0.19, 4.6, 0.19);
  part('box', pole, x, 0.27, z, 0.39, 0.3, 0.39);
  part('box', pole, x + armX * 0.51, 4.66, z + armZ * 0.51, 0.15, 0.13, 1.15, { yaw });
  part('box', 0xffeba1, x + armX * 1.01, 4.56, z + armZ * 1.01, 0.45, 0.17, 0.67, { yaw });
  part('box', pole, x + armX * 1.01, 4.69, z + armZ * 1.01, 0.55, 0.12, 0.75, { yaw });
  collide(x, z, 0.38, 0.38, 4.72);
}

function paveNetwork(THREE, scene, routes, halfWidth, walkWidth, height, color) {
  const nodes = new Map();
  const edges = [];
  const positions = [];
  const colors = [];
  const tint = new THREE.Color();

  function node(point) {
    const key = point.join(',');
    if (!nodes.has(key)) nodes.set(key, { point, arms: [] });
    return nodes.get(key);
  }

  function arm(start, end) {
    const dx = end.point[0] - start.point[0];
    const dz = end.point[1] - start.point[1];
    const length = Math.hypot(dx, dz);
    const direction = { start, dx: dx / length, dz: dz / length, length, angle: Math.atan2(dz, dx) };
    start.arms.push(direction);
    return direction;
  }

  for (const route of routes) {
    for (let i = 1; i < route.length; i++) {
      const start = node(route[i - 1]);
      const end = node(route[i]);
      edges.push([arm(start, end), arm(end, start)]);
    }
  }

  function polygon(points, y, shade) {
    tint.set(shade);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(points.map(([x, z]) => new THREE.Vector2(x, z)), [])) {
      const [x1, z1] = points[a], [x2, z2] = points[b], [x3, z3] = points[c];
      const indices = (z2 - z1) * (x3 - x1) > (x2 - x1) * (z3 - z1) ? [a, b, c] : [a, c, b];
      for (const index of indices) {
        positions.push(points[index][0], y, points[index][1]);
        colors.push(tint.r, tint.g, tint.b);
      }
    }
  }

  // A junction and its adjoining strips share portal vertices. Each strip
  // ends far enough from the vertex for its portal to clear the neighboring arm.
  function portal(direction, lateral) {
    const { start, dx, dz } = direction;
    const [x, z] = start.point;
    return [x + dx * start.inset - dz * lateral, z + dz * start.inset + dx * lateral];
  }

  const outerWidth = halfWidth + walkWidth;
  for (const current of nodes.values()) {
    const directions = current.arms.sort((a, b) => a.angle - b.angle);
    const gaps = directions.map((direction, i) =>
      directions[(i + 1) % directions.length].angle - direction.angle + (i === directions.length - 1 ? 2 * Math.PI : 0));
    const opening = Math.min(Math.PI / 2, ...gaps);
    current.inset = directions.length === 1 ? 0 : Math.max(halfWidth, outerWidth / Math.tan(opening / 2) + 0.15);
    if (directions.length === 1) continue;
    polygon(directions.flatMap(direction => [portal(direction, -halfWidth), portal(direction, halfWidth)]), height, color);
    if (!walkWidth) continue;
    for (const [i, direction] of directions.entries()) {
      const next = directions[(i + 1) % directions.length];
      polygon([portal(direction, halfWidth), portal(direction, outerWidth),
        portal(next, -outerWidth), portal(next, -halfWidth)], height + 0.045, sidewalk);
    }
  }

  for (const [start, end] of edges) {
    if (start.start.inset + end.start.inset >= start.length) {
      throw new Error('Pavement junctions overlap between ' + start.start.point + ' and ' + end.start.point);
    }
    polygon([portal(start, -halfWidth), portal(end, halfWidth),
      portal(end, -halfWidth), portal(start, halfWidth)], height, color);
    if (!walkWidth) continue;
    for (const side of [-1, 1]) {
      polygon([portal(start, side * halfWidth), portal(start, side * outerWidth),
        portal(end, -side * outerWidth), portal(end, -side * halfWidth)], height + 0.045, sidewalk);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.name = walkWidth ? 'Career City streets and sidewalks' : 'Career City walking paths';
  scene.add(mesh);
  return edges;
}

export function addStreets(THREE, scene, city) {
  const edges = paveNetwork(THREE, scene, roadRoutes, roadHalfWidth, sidewalkWidth, 0, asphalt);
  paveNetwork(THREE, scene, footpaths, 1.15, 0, 0.063, 0xe9ce9a);
  const { part } = city;
  const marking = SURFACE_GAP.trim;

  function occupiedByDriveway(x, z) {
    return workplaceLots.some(lot => {
      const dx = x - lot.x;
      const dz = z - lot.z;
      const across = dx * Math.cos(lot.yaw) - dz * Math.sin(lot.yaw);
      const forward = dx * Math.sin(lot.yaw) + dz * Math.cos(lot.yaw);
      return Math.abs(across) < sites[lot.id].width / 2 + 0.75 && forward > 0 && forward < 21;
    });
  }

  function crossing(x, z, yaw) {
    for (let stripe = -5; stripe <= 5; stripe += 2) {
      part('plane', paint, x + Math.cos(yaw) * stripe, marking, z - Math.sin(yaw) * stripe, 0.72, 2, 1, { yaw });
    }
  }

  for (const [index, [start, end]] of edges.entries()) {
    const { dx, dz, length } = start;
    const [x, z] = start.start.point;
    const yaw = Math.atan2(dx, dz);
    const first = start.start.inset;
    const last = length - end.start.inset;
    for (let meters = first + 5; meters < last - 4; meters += 7) {
      part('plane', gold, x + dx * meters, marking, z + dz * meters, 0.16, 3, 1, { yaw });
    }
    for (const [node, meters] of [[start.start, first + 1.35], [end.start, last - 1.35]]) {
      if (node.arms.length === 3) crossing(x + dx * meters, z + dz * meters, yaw);
    }
    for (let meters = first + 4; meters < last - 2; meters += 17) {
      for (const side of [-1, 1]) {
        const offset = side * (roadHalfWidth + sidewalkWidth - 0.38);
        const lampX = x + dx * meters - dz * offset;
        const lampZ = z + dz * meters + dx * offset;
        if (occupiedByDriveway(lampX, lampZ)) continue;
        if (side < 0 || index % 3 === 0) addLamp(city, lampX, lampZ, Math.atan2(dz * side, -dx * side));
        else addTree(city, lampX, lampZ, 3.35 + (index % 4) * 0.35, index, 0.045);
      }
    }
  }
  crossing(0, -20, Math.PI / 2);
  crossing(0, 28, Math.PI / 2);
}

export function addCityLimits(city, limit) {
  const { part, collide } = city;
  const fence = 0xe9dfb8;
  for (const side of [-1, 1]) {
    const edge = side * limit;
    for (const y of [0.52, 1.16, 1.79]) {
      part('box', fence, 0, y, edge, limit * 2 - 0.3, 0.16, 0.14);
      part('box', fence, edge, y, 0, 0.14, 0.16, limit * 2 - 0.3);
    }
    // Segment the broad-phase bounds at the fence posts so they stay local.
    for (let i = 0; i < 20; i++) {
      const step = limit / 10;
      const station = -limit + i * step;
      part('box', fence, station, 1.03, edge, 0.3, 2.06, 0.3);
      if (i > 0) part('box', fence, edge, 1.03, station, 0.3, 2.06, 0.3);
      collide(station + step / 2, edge, step, 0.3, 2.06);
      collide(edge, station + step / 2, 0.3, step, 2.06);
    }
    for (let i = 0; i < 10; i++) {
      const position = (i - 4.5) * 30 + Math.sin(i * 3.9 + side) * 9;
      part('crown', greens[i % greens.length], position, 1, side * (138 + Math.cos(i * 2.1) * 11),
        29 + (i % 3) * 6, 14 + (i % 4) * 5, 24 + (i % 4) * 4, { yaw: i * 0.32 });
      part('crown', greens[(i + 2) % greens.length], side * (138 + Math.sin(i * 2.6) * 10), 1, position + 10,
        26 + (i % 3) * 5, 14 + (i % 4) * 5, 29 + (i % 3) * 6, { yaw: i * 0.62 });
    }
  }
}
