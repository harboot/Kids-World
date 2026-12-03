import { SURFACE_GAP } from '../../core/geometry.js';
import { renderTree } from '../../core/objects/trees.js';
import { footpaths, roadRoutes, roadHalfWidth, sidewalkWidth, siteFootprint, sites, workplaceLots, parkingLots, infillLots, walkingRoutes, worldPoint } from './layout.js';

export const curb = 0.12;
export const sidewalkHeight = 0.20;
const drivewayHeight = 0.065;
const sidewalk = 0xd8d2bb;
const asphalt = 0x505f70;
const paint = 0xfff4d7;
const gold = 0xffc65d;
const pole = 0x30485b;
const greens = [0x468d5d, 0x64a44f, 0x368d6b, 0x8bb653];

export function addTree(city,x,z,size,variant,base=0,zone='grove',species){
  if(city.queueTree)city.queueTree({x,z,size,variant,base,zone,species});
  else renderTree(city,x,z,size,variant,base,species);
}

function addLamp({ part, collide }, x, z, yaw, base) {
  const armX = Math.sin(yaw);
  const armZ = Math.cos(yaw);
  part('pole', pole, x, base + 2.42, z, 0.19, 4.6, 0.19);
  part('box', pole, x, base + 0.27, z, 0.39, 0.3, 0.39);
  part('box', pole, x + armX * 0.51, base + 4.66, z + armZ * 0.51, 0.15, 0.13, 1.15, { yaw });
  part('box', 0xffeba1, x + armX * 1.01, base + 4.56, z + armZ * 1.01, 0.45, 0.17, 0.67, { yaw });
  part('box', pole, x + armX * 1.01, base + 4.69, z + armZ * 1.01, 0.55, 0.12, 0.75, { yaw });
  collide(x, z, 0.38, 0.38, base + 4.72);
}

function paveNetwork(THREE, scene, city, routes, halfWidth, walkWidth, height, color, driveways = []) {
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
    const triangles = THREE.ShapeUtils.triangulateShape(points.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const [a, b, c] of triangles) {
      const [x1, z1] = points[a], [x2, z2] = points[b], [x3, z3] = points[c];
      const indices = (z2 - z1) * (x3 - x1) > (x2 - x1) * (z3 - z1) ? [a, b, c] : [a, c, b];
      for (const index of indices) {
        positions.push(points[index][0], y, points[index][1]);
        colors.push(tint.r, tint.g, tint.b);
      }
    }
    return triangles.map(triangle => triangle.map(index => points[index]));
  }

  function edgeWall(points, index, top, bottom) {
    const signedArea = points.reduce((area, [x, z], i) => {
      const [nx, nz] = points[(i + 1) % points.length];
      return area + x * nz - z * nx;
    }, 0);
    const edge = [points[index], points[(index + 1) % points.length]];
    const [[x, z], [nx, nz]] = signedArea > 0 ? edge.reverse() : edge;
    tint.set(0xc0b599);
    positions.push(x, bottom, z, nx, bottom, nz, x, top, z, x, top, z, nx, bottom, nz, nx, top, nz);
    for (let vertex = 0; vertex < 6; vertex++) colors.push(tint.r, tint.g, tint.b);
  }

  function walkSurface(points, top) {
    polygon(points, top, sidewalk);
    for (const edge of points.length === 6 ? [1, 2, 4, 5] : [1, 3]) edgeWall(points, edge, top, 0);
    const xs = points.map(point => point[0]), zs = points.map(point => point[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    city.collide((minX + maxX) / 2, (minZ + maxZ) / 2, maxX - minX, maxZ - minZ, top, (x, z, radius) => {
      let inside = false;
      for (const [i, [ax, az]] of points.entries()) {
        const [bx, bz] = points[(i + 1) % points.length];
        const dx = bx - ax, dz = bz - az;
        if ((az > z) !== (bz > z) && x < ax + (z - az) * dx / dz) inside = !inside;
        const along = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        if ((x - ax - along * dx) ** 2 + (z - az - along * dz) ** 2 < radius * radius) return true;
      }
      return inside;
    }, () => false); // Sidewalks remain walkable raised surfaces, not vehicle barriers.
  }

  // A junction and its adjoining strips share portal vertices. Each strip
  // ends far enough from the vertex for its portal to clear the neighboring arm.
  function portal(direction, lateral, along = direction.start.inset) {
    const { start, dx, dz } = direction;
    const [x, z] = start.point;
    return [x + dx * along - dz * lateral, z + dz * along + dx * lateral];
  }

  const outerWidth = halfWidth + walkWidth;
  for (const current of nodes.values()) {
    const directions = current.arms.sort((a, b) => a.angle - b.angle);
    const gaps = directions.map((direction, i) =>
      directions[(i + 1) % directions.length].angle - direction.angle + (i === directions.length - 1 ? 2 * Math.PI : 0));
    const opening = Math.min(Math.PI / 2, ...gaps);
    current.inset = directions.length === 1 ? 0 : Math.max(halfWidth, outerWidth / Math.tan(opening / 2) + 0.15);
    if (directions.length === 1) continue;
    const junction = [];
    for (const [i, direction] of directions.entries()) {
      const next = directions[(i + 1) % directions.length];
      const innerStart = portal(direction, halfWidth), innerEnd = portal(next, -halfWidth);
      const outside = gaps[i] > Math.PI + 1e-5;
      const corner = lateral => {
        const distance = lateral / (1 - direction.dx * next.dx - direction.dz * next.dz);
        const [x, z] = current.point;
        return [x + (next.dz - direction.dz) * distance, z + (direction.dx - next.dx) * distance];
      };
      // A bend's outside curbs must meet at their offset-line intersection.
      // Joining their portals directly cuts a diagonal sidewalk across the road.
      const innerCorner = outside ? [corner(halfWidth)] : [];
      const outerCorner = outside ? [corner(outerWidth)] : [];
      junction.push(portal(direction, -halfWidth), innerStart, ...innerCorner);
      if (walkWidth) walkSurface([innerStart, portal(direction, outerWidth), ...outerCorner,
        portal(next, -outerWidth), innerEnd, ...innerCorner], sidewalkHeight, true);
    }
    polygon(junction, height, color);
  }

  for (const [start, end] of edges) {
    if (start.start.inset + end.start.inset >= start.length) {
      throw new Error('Pavement junctions overlap between ' + start.start.point + ' and ' + end.start.point);
    }
    polygon([portal(start, -halfWidth), portal(end, halfWidth),
      portal(end, -halfWidth), portal(start, halfWidth)], height, color);
    if (!walkWidth) continue;
    for (const side of [-1, 1]) {
      const first = start.start.inset;
      const last = start.length - end.start.inset;
      const [originX, originZ] = start.start.point;
      const { dx, dz } = start;
      const cuts = driveways.flatMap(({ x, z, width, yaw }) => {
        const across = (z - originZ) * dx - (x - originX) * dz;
        const along = (x - originX) * dx + (z - originZ) * dz;
        const facing = (Math.sin(yaw) * dz - Math.cos(yaw) * dx) * side;
        if (facing < 0.9 || Math.abs(across - side * halfWidth) > 0.3 ||
          along - width / 2 <= first || along + width / 2 >= last) return [];
        return [[along - width / 2, along + width / 2]];
      }).sort((a, b) => a[0] - b[0]);
      let cursor = first;
      for (const [from, to] of [...cuts, [last, last]]) {
        const high = [portal(start, side * halfWidth, cursor), portal(start, side * outerWidth, cursor),
          portal(start, side * outerWidth, from), portal(start, side * halfWidth, from)];
        walkSurface(high, sidewalkHeight);
        if (cursor !== first) edgeWall(high, 0, sidewalkHeight, drivewayHeight);
        if (to === last) break;
        edgeWall(high, 2, sidewalkHeight, drivewayHeight);
        walkSurface([portal(start, side * halfWidth, from), portal(start, side * outerWidth, from),
          portal(start, side * outerWidth, to), portal(start, side * halfWidth, to)], drivewayHeight);
        cursor = to;
      }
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
  const driveways = [
    ...workplaceLots.map(lot => {
      const { openings } = siteFootprint(sites[lot.id]);
      const first = openings[0], last = openings.at(-2);
      const left = first.x - first.width / 2;
      const right = last.x + last.width / 2;
      const [x, z] = worldPoint(lot, (left + right) / 2, 14);
      return { x, z, yaw: lot.yaw, width: right - left + 1.3 };
    }),
    ...parkingLots.map(lot => {
      const [x, z] = worldPoint(lot, 0, lot.curbDistance);
      return { x, z, yaw: lot.yaw, width: 6.2 };
    }),
  ];
  const edges = paveNetwork(THREE, scene, city, roadRoutes, roadHalfWidth, sidewalkWidth, 0, asphalt, driveways);
  paveNetwork(THREE, scene, city, footpaths, 1.15, 0, 0.063, 0xe9ce9a);
  const { part } = city;
  const marking = SURFACE_GAP.trim;
  const landmarkShops = infillLots.filter(lot => lot.display);

  function hidesShop(x, z) {
    return landmarkShops.some(lot => {
      const dx = x - lot.x, dz = z - lot.z;
      const across = dx * Math.cos(lot.yaw) - dz * Math.sin(lot.yaw);
      const forward = dx * Math.sin(lot.yaw) + dz * Math.cos(lot.yaw);
      return Math.abs(across) < lot.width / 2 + 1.2 && forward > lot.depth / 2 && forward < lot.depth / 2 + 12;
    });
  }

  function occupiedByDriveway(x, z) {
    if (parkingLots.some(lot => {
      const [x0, z0] = worldPoint(lot, 0, lot.curbDistance);
      return Math.hypot(x - x0, z - z0) < 3.8;
    })) return true;
    return workplaceLots.some(lot => {
      const dx = x - lot.x;
      const dz = z - lot.z;
      const across = dx * Math.cos(lot.yaw) - dz * Math.sin(lot.yaw);
      const forward = dx * Math.sin(lot.yaw) + dz * Math.cos(lot.yaw);
      return Math.abs(across) < sites[lot.id].width / 2 + 0.75 && forward > 0 && forward < 21;
    });
  }

  function blocksPedestrianRoute(x, z) {
    return walkingRoutes.some(({ points }) => points.slice(1).some(([bx, bz], index) => {
      const [ax, az] = points[index];
      const dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - ax - t * dx, z - az - t * dz) < 1.08;
    }));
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
        const atTowerEntry=infillLots.some(lot=>(lot.tower==='slate'||lot.tower==='cedar') &&
          Math.abs(lampZ-lot.z)<2 && Math.abs(lampX-(lot.x-lot.depth/2))<3.5);
        const atNorthEntry=infillLots.some(lot=>{
          if(!lot.frontage)return false;
          const [doorX,doorZ]=worldPoint(lot,lot.frontage.endsWith('-home')?-lot.width*.24:0,lot.depth/2);
          if(lot.frontage==='east-home')return lampX>doorX&&lampX<doorX+7&&Math.abs(lampZ-doorZ)<1.35;
          return lampZ<doorZ && lampZ>doorZ-7 && Math.abs(lampX-doorX)<(lot.frontage==='north-home'?1.35:1.9);
        });
        if (atNorthEntry || atTowerEntry || occupiedByDriveway(lampX, lampZ) || blocksPedestrianRoute(lampX, lampZ)) continue;
        if (side < 0 || index % 3 === 0) addLamp(city, lampX, lampZ, Math.atan2(dz * side, -dx * side), sidewalkHeight);
        else if (!hidesShop(lampX, lampZ)) {
          const treeOffset=side*(roadHalfWidth+sidewalkWidth+1.15);
          addTree(city,x+dx*meters-dz*treeOffset,z+dz*meters+dx*treeOffset,
            3.35+(index%4)*.35,index+Math.floor(meters/17),0,'street',
            ['cypress','palm','oak'][Math.floor(meters/17)%3]);
        }
      }
    }
  }
  crossing(0, -20, Math.PI / 2);
  crossing(0, 28, Math.PI / 2);
  crossing(43, 18.5, 0);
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
