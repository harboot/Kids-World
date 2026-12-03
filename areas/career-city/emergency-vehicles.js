import { rectangleBounds } from '../../core/geometry.js';
import { overlaps } from '../../core/movement.js';
import { createVehicleDriving } from '../../core/vehicle-driving.js';
import { addFireEngineControls } from './fire-engine-controls.js';
import { addPatrolCarBody } from './patrol-car.js';
import { addAmbulanceBody } from './ambulance.js';
import { worldPoint } from './layout.js';
import { curb, sidewalkHeight } from './streets.js';

const rubber = 0x253039;
const steel = 0xaabbbf;
const cream = 0xffefcf;
const glass = 0x507c8b;

export function buildServiceVehicle(THREE, scene, kit, service, obstacles, playerRadius, parking) {
  const { part, batchParts } = kit;
  const { width, depth, height, id, lot, bayX, front, color } = service;
  const fire = id === 'firefighter';
  const ambulance = id === 'paramedic';
  const police = id === 'police';
  const [homeX, homeZ] = worldPoint(lot, parking?.x ?? bayX, parking?.z ?? (front - 2.85));
  const ground = new THREE.Group();
  ground.name = service.vehicle;
  scene.add(ground);
  const bodyWidth = width - 0.24;
  const top = height - 0.22;
  const tyre = fire ? 0.89 : ambulance ? 0.74 : 0.66;
  const cabZ = depth * (fire || ambulance ? 0.27 : 0.02);
  const cabDepth = depth * (fire ? 0.34 : ambulance ? 0.35 : 0.47);
  const belt = fire ? 1.23 : ambulance ? 1.18 : 1.04;

  const rearDoors = [];
  const cabinWindows = [];
  const patrol = police ? addPatrolCarBody(THREE,kit,ground,{width,depth,color,parking}) : undefined;
  const medical=ambulance ? addAmbulanceBody(THREE,kit,ground,{width,depth,height,color}) : undefined;
  if(police)cabinWindows.push(patrol.upper);
  else if(ambulance){cabinWindows.push(medical.upper);rearDoors.push(...medical.rearDoors);}
  else {
  part(ground, 'box', rubber, 0, 0.46, 0, bodyWidth * 0.93, 0.35, depth - 0.28);
  part(ground, 'box', color, 0, (belt + 0.53) / 2, 0, bodyWidth, belt - 0.53, depth - 0.15);
  const roof = part(ground, 'box', cream, 0, top - 0.073, cabZ, bodyWidth * 0.93, 0.146, cabDepth);
  roof.name = 'Cab roof';
  const windscreen = part(ground, 'box', glass, 0, (top + belt) / 2, cabZ + cabDepth / 2 - 0.075,
    bodyWidth * 0.89, top - belt - 0.12, 0.082);
  windscreen.rotation.x = fire ? -0.12 : -0.28;
  cabinWindows.push(windscreen);
  if(fire)cabinWindows.push(roof);
  for (const side of [-1, 1]) {
    const sx = side * bodyWidth * 0.45;
    cabinWindows.push(part(ground, 'box', glass, sx, (top + belt) / 2, cabZ, 0.05, top - belt - 0.22, cabDepth - 0.25));
    for (const z of [cabZ - cabDepth / 2 + 0.07, cabZ + cabDepth / 2 - 0.15]) {
      const pillar = part(ground, 'box', color, sx, (top + belt) / 2, z, 0.095, top - belt + 0.02, 0.12);
      if (fire) cabinWindows.push(pillar);
    }
    part(ground, 'box', cream, sx * 1.11, belt - 0.16, cabZ, 0.045, 0.10, cabDepth - 0.13);
    if (!fire && !ambulance) {
      part(ground, 'box', cream, side * (bodyWidth / 2 + 0.006), 0.87, cabZ - 0.18, 0.031, 0.32, 1.27);
      const badge = part(ground, 'gem', 0xc79a54, side * (bodyWidth / 2 + 0.035), 0.87, cabZ - 0.16,
        0.035, 0.25, 0.22);
      badge.rotation.x = 0.1;
    }
    part(ground, 'box', rubber, side * width * 0.43, belt + 0.19, cabZ + cabDepth * 0.33, 0.23, 0.21, 0.12);
    part(ground, 'box', 0xfff2ad, side * bodyWidth * 0.34, belt - 0.21, depth / 2 - 0.067, 0.31, 0.22, 0.084, true);
    part(ground, 'box', 0xd84344, side * bodyWidth * 0.39, belt - 0.20, -depth / 2 + 0.057, 0.22, 0.23, 0.07);
  }
  part(ground, 'box', steel, 0, 0.52, depth / 2 - 0.022, bodyWidth + 0.05, 0.16, 0.14);
  part(ground, 'box', rubber, 0, belt - 0.19, depth / 2 - 0.052, bodyWidth * 0.55, 0.24, 0.09);
  part(ground, 'box', steel, 0, 0.52, -depth / 2 + 0.032, bodyWidth + 0.05, 0.17, 0.14);

  if (fire || ambulance) {
    const boxLength = depth / 2 + cabZ - cabDepth / 2 - 0.14;
    const rearZ = -depth / 2 + 0.11 + boxLength / 2;
    if (fire) part(ground, 'box', color, 0, (top + belt) / 2, rearZ, bodyWidth, top - belt, boxLength);
    else part(ground, 'box', cream, 0, top - 0.08, rearZ, bodyWidth, 0.16, boxLength);
    for (const side of [-1, 1]) {
      if (fire) {
        const sx = side * (bodyWidth / 2 + 0.035);
        part(ground, 'box', steel, sx, 1.64, rearZ, 0.08, 0.91, boxLength * 0.69);
        for (const y of [1.31, 1.47, 1.63, 1.79, 1.95]) {
          part(ground, 'box', glass, sx + side * 0.043, y, rearZ, 0.013, 0.032, boxLength * 0.65);
        }
        part(ground, 'box', steel, side * bodyWidth * 0.26, top + 0.037, rearZ, 0.12, 0.079, boxLength * 0.92);
      } else {
        part(ground, 'box', cream, side * (bodyWidth / 2 - 0.06), (top + belt) / 2 - 0.031, rearZ,
          0.12, top - belt - 0.062, boxLength);
        const sx = side * (bodyWidth / 2 + 0.022);
        part(ground, 'box', color, sx, belt + 0.19, rearZ, 0.055, 0.21, boxLength - 0.08);
        part(ground, 'box', color, sx + side * 0.006, belt + 0.77, rearZ - 0.36, 0.053, 0.67, 0.17);
        part(ground, 'box', color, sx + side * 0.031, belt + 0.77, rearZ - 0.36, 0.019, 0.18, 0.69);
        const door = new THREE.Group();
        door.position.set(side * (bodyWidth / 2 - 0.063), belt, -depth / 2 + 0.08);
        ground.add(door);
        const doorX = -side * (bodyWidth / 4 - 0.03);
        part(door, 'box', cream, doorX, (top - belt) / 2, 0, bodyWidth / 2 - 0.076, top - belt - 0.065, 0.12);
        part(door, 'box', glass, doorX, 0.78, -0.066, 0.56, 0.51, 0.064);
        part(door, 'box', color, doorX, 0.26, -0.068, bodyWidth / 2 - 0.13, 0.17, 0.047);
        rearDoors.push({ door, side });
      }
    }
    if (fire) {
      for (const fraction of [-0.43, -0.29, -0.15]) {
        part(ground, 'box', steel, 0, top + 0.062, rearZ + fraction * boxLength, 1.29, 0.076, 0.11);
      }
    }
  } else {
    part(ground, 'box', cream, 0, belt + 0.015, -depth * 0.34, bodyWidth * 0.96, 0.14, depth * 0.24);
    cabinWindows.push(part(ground, 'box', glass, 0, (top + belt) / 2, cabZ - cabDepth / 2 + 0.065,
      bodyWidth * 0.86, top - belt - 0.15, 0.083));
  }
  }
  const controls = police ? patrol : ambulance ? medical : fire && !parking ? addFireEngineControls(THREE, kit, ground, { width: bodyWidth, belt, cabZ, cabDepth }) : undefined;
  if (parking?.ladder) {
    for (const side of [-1, 1]) part(ground, 'box', steel, side * 0.39, top + 0.19, -0.63, 0.10, 0.085, 3.56);
    for (let i = 0; i < 9; i++) part(ground, 'box', cream, 0, top + 0.2, -2.16 + i * 0.39, 0.76, 0.061, 0.071);
  }
  const barZ = fire ? -depth * 0.37 : police ? -0.16 : -.55;
  const lightParent=police?patrol.upper:ambulance?medical.upper:ground;
  part(lightParent, 'box', rubber, 0, top + 0.06, barZ, bodyWidth * 0.68, 0.145, 0.3);
  const lights = [-1, 1].map(side => {
    const x = side * bodyWidth * 0.18;
    const tint = fire || side < 0 ? 0xda5550 : 0x4c88cc;
    part(lightParent, 'box', tint, x, top + 0.143, barZ, bodyWidth * 0.29, 0.15, 0.26);
    return part(lightParent, 'box', fire || side < 0 ? 0xff6558 : 0x66b9ff, x, top + 0.164, barZ, bodyWidth * 0.292, 0.149, 0.266, true);
  });

  const wheels = [];
  for (const side of [-1, 1]) {
    for (const z of [-depth * 0.295, depth * 0.3]) {
      const x = side * (width / 2 - 0.16);
      if (parking) {
        part(ground, 'wheel', rubber, x, tyre / 2, z, 0.31, tyre, tyre);
        part(ground, 'wheel', steel, x + side * 0.162, tyre / 2, z, 0.056, tyre * 0.59, tyre * 0.59);
        part(ground, 'box', rubber, x + side * 0.195, tyre / 2, z, 0.027, tyre * 0.12, tyre * 0.39);
        continue;
      }
      const pivot = new THREE.Group();
      pivot.position.set(x, tyre / 2, z);
      ground.add(pivot);
      const axle = new THREE.Group();
      pivot.add(axle);
      part(axle, 'wheel', rubber, 0, 0, 0, 0.31, tyre, tyre);
      part(axle, 'wheel', steel, side * 0.162, 0, 0, 0.056, tyre * 0.59, tyre * 0.59);
      part(axle, 'box', rubber, side * 0.195, 0, 0, 0.027, tyre * 0.12, tyre * 0.39);
      wheels.push({ pivot, axle, side, front: z > 0 });
    }
  }
  batchParts(ground, parking ? lights : [...cabinWindows, ...lights]);

  const pavement = obstacles.filter(o => o.height > curb && o.height <= sidewalkHeight && o.overlapsVehicle);
  const footprint = { x: homeX, z: homeZ, width, depth, yaw: lot.yaw };
  const hull = { height, ...(parking ? { staticCollision: true } : { dynamicCollision: true }), footprint, touches(x, z) {
    const dx = x - footprint.x, dz = z - footprint.z;
    const u = Math.max(0, Math.abs(dx * cos - dz * sin) - width / 2);
    const v = Math.max(0, Math.abs(dx * sin + dz * cos) - depth / 2);
    return u * u + v * v < playerRadius * playerRadius;
  } };
  obstacles.push(hull);
  let cos, sin;
  function pose(x, z, yaw, left = 0, right = 0, throttle = 0, steer = 0, dt) {
    const grade = Math.max(0, Math.min(1, (lot.z + 14 - z) / 2.5));
    const onApron = z > lot.z + front - 16 && Math.abs(x - lot.x) < sitesHalfWidth;
    // Sample the four wheel positions, so curb contact comes in gradually
    // as each axle crosses the pavement rather than lifting the whole car at once.
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    let raised = 0;
    for (const u of [-width * 0.38, width * 0.38]) {
      for (const v of [-depth * 0.295, depth * 0.30]) {
        const px = x + c * u + sn * v, pz = z - sn * u + c * v;
        if (pavement.some(o => overlaps(o, px, pz))) raised += sidewalkHeight / 4;
      }
    }
    const targetY = Math.max(raised, onApron ? grade * curb : 0);
    // Direct poses (reset/teleport) snap; live driving eases the suspension.
    const y = Number.isFinite(dt) ? ground.position.y + (targetY - ground.position.y) *
      (1 - Math.exp(-9 * Math.max(0, dt))) : targetY;
    ground.position.set(x, y, z);
    ground.rotation.y = yaw;
    cos = Math.cos(yaw);
    sin = Math.sin(yaw);
    Object.assign(footprint, { x, z, yaw });
    Object.assign(hull, rectangleBounds(x, z, Math.abs(cos) * width + Math.abs(sin) * depth,
      Math.abs(sin) * width + Math.abs(cos) * depth), { height: height + y });
    for (const { pivot, axle, side, front } of wheels) {
      axle.rotation.x += (side < 0 ? left : right) / (tyre / 2);
      if (front) pivot.rotation.y = steer * 0.38;
    }
    controls?.steer(steer);
  }

  const sitesHalfWidth = id === 'paramedic' ? 12 : 11.5;
  function setRearDoors(open) {
    for (const { door, side } of rearDoors) door.rotation.y = side * (open ? -1.45 : 0);
  }
  function reset() {
    for (const { axle } of wheels) axle.rotation.x = 0;
    pose(homeX, homeZ, lot.yaw + (parking?.yaw ?? 0));
    updateLights(false, 0, true);
    setRearDoors(false);
    controls?.reset();
  }
  function updateLights(active, time, reduced, occupied = false) {
    for (const [index, light] of lights.entries()) light.visible = active && (reduced || Math.floor(time * 5) % 2 === index);
    for (const window of cabinWindows) window.visible = !occupied;
  }
  reset();
  const dimensions = { width, depth, groundRelative: true, eyeHeight: police ? 1.58 : ambulance ? 1.86 : top - 0.24,
    seatZ: police ? -0.03 : ambulance ? .78 : cabZ - cabDepth * 0.27, seatX: police ? -0.44 : ambulance ? -.49 : -width * 0.19,
    boardX: width / 2 + 0.54, boardZ: cabZ, trackOffset: width * 0.39, pitch: fire ? -0.25 : police ? -0.09 : -0.13 };
  return { ground, homeX, homeZ, dimensions, ownObstacles: [hull], reset, pose, updateLights, setRearDoors, controls };
}

export function driveServiceVehicle(options, model, service, canBoard) {
  return createVehicleDriving({ ...options, model, dimensions: model.dimensions, label: service.vehicle, canBoard,
    config: { forward: service.speed, reverse: 4.3, acceleration: 7.7, braking: 11, turn: 1.62 } });
}
