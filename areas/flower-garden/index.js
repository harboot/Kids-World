import { gardenViewpoints } from './garden-viewpoints.js';
import { createGardenScenes } from './garden-scenes.js';
import { createRabbitHillScene } from './rabbit-hill-scene.js';
import { createCollisionGrid } from '../../core/collision-grid.js';
import { PLAYER_RADIUS } from '../../core/movement.js';
import { spatialBuckets, registerDistanceBatch } from '../../core/object-distance.js';
import { addMesh, rectangleBounds } from '../../core/geometry.js';
import { EYE_HEIGHT } from '../../core/player.js';
import { seededRandom } from '../../core/random.js';
import { wildflowerRows } from '../../core/objects/flower-recipes.js';
import { createAnimals } from './garden-animals.js';
import { addBalloon } from './garden-balloon.js';
import { addGardenBirds } from './garden-birds.js';
import { addGardenWildlife } from './garden-wildlife.js';
import { addGardenDecor } from './garden-decor.js';
import { createGardenWind, addPondAtmosphere } from './garden-environment.js';
import { createGardenBatcher } from './garden-batches.js';
import { addCabin } from './garden-cabin.js';
import { addCave, CAVE_MOUTHS } from './garden-cave.js';
import { addMonkey, MONKEY_TREE } from './garden-monkey.js';
import { addOrchard } from './garden-orchard.js';
import { addPanorama } from './garden-panorama.js';
import { addPond, blocksPondTravel, bridgeDeckHeight } from './garden-pond.js';
import { addRabbits } from './garden-rabbits.js';
import { addShelter } from './garden-shelters.js';
import { addHillPath, createTerrain, drawTerrain } from './garden-terrain.js';
import { metadata } from './metadata.js';
import { music } from './music.js';

export const flowerGarden = {
  ...metadata,
  music,
  load: loadGarden,
};

export default flowerGarden;

function loadGarden({ THREE, scene, viewmodel, camera, touch, playerRadius = .34, completeLevel, playCue, notify,
  reducedMotion, signal }) {
  const { width, depth } = flowerGarden;
  const obstacles = [];
  const gates = [];
  const birdShelters = [];
  const gateWidth = 1.64;
  const gateHeight = 1.2;
  const terrain = createTerrain(width, depth);
  const { getTerrainHeight } = terrain;
  const box = new THREE.BoxGeometry(1, 1, 1);
  const facet = new THREE.IcosahedronGeometry(1, 0);
  const disk = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);
  const matte = color => new THREE.MeshLambertMaterial({ color });
  const grass = matte(0x8ba75f);
  const path = matte(0xe7c88d);
  const wood = matte(0x935d3b);
  const rails = matte(0xe8bf86);
  const caps = matte(0xf3d4a1);
  const hedge = matte(0x5d874d);
  const roofRed = matte(0xbf664d);
  const roofBlue = matte(0x6692a2);
  const transform = new THREE.Object3D();
  const batchParts = createGardenBatcher(THREE);
  const wind = createGardenWind(THREE, getTerrainHeight, reducedMotion);

  scene.background = new THREE.Color(0xb2d9e3);
  scene.fog = new THREE.Fog(0xb2d9e3, 42, 113);
  scene.add(new THREE.HemisphereLight(0xfff3dc, 0x829866, 1.85));
  const sun = new THREE.DirectionalLight(0xfff0c7, 2);
  sun.position.set(-19, 27, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(touch ? 512 : 1024);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 35, bottom: -35, near: 1, far: 80 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  function mesh(geometry, material, x, y, z, sx, sy, sz, parent = scene, shadow = false) {
    const object = addMesh(THREE, parent, geometry, material, x, y, z, sx, sy, sz);
    object.castShadow = shadow;
    object.receiveShadow = true;
    return object;
  }

  function collision(x, z, sx, sz, height) {
    return { ...rectangleBounds(x, z, sx, sz), height, staticCollision: true };
  }

  mesh(box, grass, 0, -0.54, 0, 216, 0.1, 216);
  drawTerrain(THREE, scene, terrain);
  addHillPath(THREE, { scene, getTerrainHeight, instances, matte });
  mesh(box, path, 0, 0.005, 0.55, 1.56, 0.01, 44.1);
  mesh(box, path, -7.1, 0.007, 4.18, 14.3, 0.014, 1.35);
  mesh(box, path, -14.0, 0.009, 4.65, 2.55, 0.018, 1.27);
  for (const { x, z, direction } of CAVE_MOUTHS) {
    mesh(box, path, x + direction * 1.4, .016, z, 2.81, .026, 1.81);
    mesh(disk, path, x + direction * 2.7, .023, z, .82, 1, .9);
  }
  mesh(disk, path, 0, 0.016, 4.9, 2.1, 1, 3.35);
  for (const side of [-1, 1]) {
    const branch = mesh(box, path, side * 2.62, 0.009, 0.55, 1.5, 0.012, 6.5);
    branch.rotation.y = -side * 0.94;
    mesh(box, hedge, side * (width / 2 + 0.23), 0.33, 0, 0.53, 0.66, depth);
    mesh(box, hedge, 0, 0.33, side * (depth / 2 + 0.23), width, 0.66, 0.53);
  }

  const posts = [];
  const boards = [];
  const postGap = 2.7;
  const fenceHeight = 1.4;
  const railHeights = [0.44, fenceHeight - 0.085];
  function fence(x, z, length, across) {
    const segments = Math.ceil(length / postGap);
    for (let index = 0; index <= segments; index++) {
      const offset = length * (index / segments - 0.5);
      posts.push([x + (across ? offset : 0), z + (across ? 0 : offset)]);
    }
    boards.push({ x, z, length, across });
    obstacles.push(collision(x, z, across ? length : 0.23, across ? 0.23 : length, fenceHeight));
  }

  function gate(center, z, kind) {
    const span = gateWidth;
    const leaf = new THREE.Group();
    leaf.name = kind === 'cow' ? 'Cow pen gate' : 'Chicken pen gate';
    leaf.position.set(center - span / 2, 0, z);
    scene.add(leaf);
    for (const y of railHeights) {
      mesh(box, caps, span / 2, y - .16, 0, span - .09, .17, .11, leaf);
    }
    for (const offset of [.09, span - .09]) {
      mesh(box, wood, offset, gateHeight / 2, 0, .14, gateHeight, .16, leaf);
    }
    mesh(box, caps, span / 2, .69, .12, .12, 1.27, .09, leaf).rotation.z = -.95;
    mesh(box, roofBlue, span - .25, .96, .115, .22, .14, .12, leaf);
    let open = false;

    function touches(x, z, angle) {
      const dx = x - leaf.position.x;
      const dz = z - leaf.position.z;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const localX = dx * c - dz * s;
      const localZ = dx * s + dz * c;
      const edgeX = Math.max(0, -localX, localX - span);
      const edgeZ = Math.max(0, Math.abs(localZ) - 0.085);
      return edgeX * edgeX + edgeZ * edgeZ < playerRadius * playerRadius;
    }
    // A fixed broad-phase envelope covers every possible hinge angle.
    // Exact rotating leaf collision remains in touches().
    obstacles.push({ ...rectangleBounds(leaf.position.x,leaf.position.z,2*(span+.085),2*(span+.085)),
      staticCollision:true, height:gateHeight, touches:(x,z)=>touches(x,z,leaf.rotation.y) });
    gates.push({
      update(dt, player) {
        const near = player && Math.abs(player.y - EYE_HEIGHT) < 1.1 &&
          Math.hypot(player.x - center, player.z - z) < (open ? 3.05 : 2.48);
        const target = near ? Math.PI / 2 : 0;
        const maxStep = reducedMotion?.() ? Math.PI / 2 : 3.4 * dt;
        const nextAngle = leaf.rotation.y + THREE.MathUtils.clamp(target - leaf.rotation.y, -maxStep, maxStep);
        if (player && touches(player.x, player.z, nextAngle) && !touches(player.x, player.z, leaf.rotation.y)) return;
        if (Boolean(near) !== open) {
          open = Boolean(near);
          playCue?.([[open ? 59 : 52, { endPitch: open ? 44 : 37, duration: .12, level: .13, wave: 'triangle' }]]);
        }
        leaf.rotation.y = nextAngle;
        if (open && nextAngle === target) finishMission(kind === 'cow' ? 'cow-gate' : 'chicken-gate');
      },
      reset() {
        open = false;
        leaf.rotation.y = 0;
      },
    });
  }

  function pen(left, right, front, back, kind, roof) {
    const center = (left + right) / 2;
    const wing = ((right - left) - gateWidth) / 2;
    fence(left, (front + back) / 2, back - front, false);
    fence(right, (front + back) / 2, back - front, false);
    fence(center, front, right - left, true);
    fence(left + wing / 2, back, wing, true);
    fence(right - wing / 2, back, wing, true);
    gate(center, back, kind);
    addShelter(THREE, { scene, mesh, box, facet, matte, collision, obstacles, batchParts }, kind, center, front + 1.13, roof);
    birdShelters.push({ kind, x: center, z: front + 1.13, y: 2.313 });
  }

  pen(-9.8, -0.9, -11.5, -2.1, 'cow', roofRed);
  pen(0.8, 9.4, -10.1, -2.1, 'chicken', roofBlue);

  function instances(geometry, material, rows, colors, shadow = false, distance = 0, spatial = Boolean(distance), sways = false) {
    const groups = spatial ? spatialBuckets(rows, row => [row[0],row[2]]) : [rows.map((_,i)=>i)];
    for (const [cell, indices] of groups.entries()) {
      if (!indices.length) continue;
      const batchGeometry = sways ? wind.geometry(geometry, material, indices.map(i => rows[i])) : geometry;
      const batch = new THREE.InstancedMesh(batchGeometry, material, indices.length);
      if (spatial) batch.name = 'Garden decorative cell ' + cell;
      indices.forEach((source, index) => {
        const [x,y,z,sx,sy,sz,angle=0,pitch=0]=rows[source];
        transform.position.set(x, y, z);
        transform.scale.set(sx, sy, sz);
        transform.rotation.set(pitch, angle, 0);
        transform.updateMatrix();
        batch.setMatrixAt(index, transform.matrix);
        if (colors) batch.setColorAt(index, colors[source]);
      });
      batch.castShadow = shadow;
      batch.receiveShadow = true;
      batch.computeBoundingSphere();
      if (sways) batch.boundingSphere.radius += .35;
      scene.add(batch);
      if (distance) registerDistanceBatch(scene, batch, distance);
    }
  }

  instances(box, wood, posts.map(([x, z]) => [x, 0.75, z, 0.21, 1.5, 0.21]), null, true);
  instances(box, caps, posts.map(([x, z]) => [x, 1.49, z, 0.3, 0.13, 0.3]), null, true);
  instances(box, rails, boards.flatMap(({ x, z, length, across }) => railHeights
    .map(y => [x, y, z, across ? length : 0.12, 0.17, across ? 0.12 : length])), null, true);

  const trees = [
    [-10.7, 4.95, 1.1], [13.7, 3.6, 1], [-15.8, -3.2, 1.1], [14.6, -6.8, 1.15],
    MONKEY_TREE, [-12.4, -13, 0.94], [14.1, -13, 0.92], [-11.8, -18.7, 1.14], [10.6, -13.7, 1.02],
    [-6, -18, 0.84], [5.8, -13.65, 0.9], [-20.2, 4.4, 1.2], [20.5, 16.4, 1.1],
  ];
  const greens = [0x6d984e, 0x82a751, 0x578342].map(color => new THREE.Color(color));
  const crowns = trees.flatMap(([x, z, s]) => {
    const y = getTerrainHeight(x, z);
    return [
      [x, y + 2.7 * s, z, 1.6 * s, 1.43 * s, 1.47 * s],
      [x + 0.77 * s, y + 2.43 * s, z + 0.26, 0.92 * s, 0.91 * s, 0.89 * s, 0.6],
      [x - 0.71 * s, y + 3.12 * s, z - 0.34, 1.02 * s, 0.91 * s, 0.92 * s, 1.1],
    ];
  });
  instances(box, wood, trees.map(([x, z, s]) => [x, getTerrainHeight(x, z) + 1.15 * s, z, 0.32 * s, 2.3 * s, 0.32 * s]), null, true);
  instances(facet, matte(0xffffff), crowns, crowns.map((_, i) => greens[i % 3]), true);
  for (const [x, z, s] of trees) obstacles.push(collision(x, z, 0.32 * s, 0.32 * s, getTerrainHeight(x, z) + 2.3 * s));

  const flowerBeds = [
    [-3.8, 6.8, 1.9, 2, 0], [3.6, 6.4, 1.9, 2.1, 1], [-6.1, 2.8, 1.85, 1.65, 2],
    [6.1, 2.5, 1.8, 1.65, 0], [-11.5, 1.1, 1.85, 2.7, 1], [11.55, -0.5, 2.05, 3.1, 2],
    [-12, -9.5, 1.6, 3, 0], [12.7, -12.2, 2.8, 3.6, 1], [-4, -15.5, 2.4, 1.7, 2],
    [3.3, -15.2, 1.95, 1.75, 0], [-6.35, 12.7, 1.25, 1.8, 1], [8.1, 11.5, 2.15, 1.95, 2],
    [14.2, 10.75, 1.0, 1.25, 1], [19.7, 11.4, 1.15, 1.25, 2], [17.75, 16.3, 1.55, 1.05, 0],
    [-11.05, 21.9, 1.05, 0.93, 2], [-19.05, 22.1, 0.86, 0.71, 0],
  ];
  const random = seededRandom(728);
  const stems = [];
  const leaves = [];
  const petals = [];
  const centers = [];
  const petalColors = [];
  const flowerColors = [0xf2b247, 0xd96590, 0x9980d1, 0xf4d98d, 0xf395aa, 0xc1a4e8].map(hex => new THREE.Color(hex));
  for (const [cx, cz, rx, rz, color] of flowerBeds) {
    for (let i = 0; i < 26; i++) {
      const angle = 2 * Math.PI * random();
      const radius = Math.sqrt(random());
      const x = cx + Math.cos(angle) * radius * rx;
      const z = cz + Math.sin(angle) * radius * rz;
      const y = getTerrainHeight(x, z);
      const h = 0.28 + random() * 0.38;
      const bloom = 0.085 + random() * 0.065;
      const rows=wildflowerRows({x,y,z,h,bloom,angle});
      stems.push(...rows.stems);leaves.push(...rows.leaves);centers.push(...rows.centers);
      petals.push(...rows.petals);
      for(const row of rows.petals)petalColors.push(flowerColors[color + (i % 4 === 0 ? 3 : 0)]);
    }
  }
  instances(box, matte(0x4e823e), stems, null, false, 0, true, true);
  instances(facet, matte(0x6d9d4e), leaves, null, false, 0, true, true);
  instances(facet, matte(0xffffff), petals, petalColors, false, 0, true, true);
  instances(facet, matte(0xffc950), centers, null, false, 0, true, true);

  const granite = matte(0x939a81);
  const hillRocks = [[12.55, 9.6, 0.72, 0.52, 0.57], [19.95, 9.18, 0.86, 0.79, 0.74],
    [13.25, 15.9, 0.69, 0.63, 0.65], [19.45, 18.3, 1.05, 0.76, 0.72]];
  for (const [x, z, sx, sy, sz] of hillRocks) {
    const y = getTerrainHeight(x, z);
    mesh(facet, granite, x, y + sy * 0.37, z, sx, sy, sz, scene, true).rotation.y = x;
    obstacles.push(collision(x, z, sx * 1.42, sz * 1.48, y + sy * 1.22));
  }

  const completed = new Set();
  function finishMission(id) {
    if (completed.has(id)) return;
    completed.add(id);
    if (!objectives.every(({ id }) => completed.has(id))) return;
    completeLevel?.('garden');
    notify?.('Flower Garden complete!');
  }

  const visualKit = { scene, mesh, box, facet, matte, instances, batchParts, reducedMotion, signal, playCue, finishMission };
  const panorama = addPanorama(THREE, visualKit);
  const birds = addGardenBirds(THREE, { scene, shelters: birdShelters, reducedMotion });
  const cave = addCave(THREE, visualKit);
  const balloon = addBalloon(THREE, { ...visualKit, camera });
  const monkey = addMonkey(THREE, visualKit);
  const cabin = addCabin(THREE, { ...visualKit, obstacles, collision });
  const animals = createAnimals(THREE, scene, playerRadius, finishMission, playCue);
  const rabbits = addRabbits(THREE, {
    ...visualKit, obstacles, collision, getTerrainHeight, playerRadius,
    feedRabbits: () => finishMission('rabbits'),
  });
  const orchard = addOrchard(THREE, {
    ...visualKit, viewmodel, obstacles, collision, getTerrainHeight, table: cabin.table,
    deliver: () => finishMission('apples'),
  });
  const pond = addPond(THREE, {
    ...visualKit, obstacles, getTerrainHeight, playerRadius,
    feedFish: () => finishMission('fish'),
  });

  const wildlife = addGardenWildlife(THREE, { scene, getTerrainHeight, reducedMotion, flowerBeds });

  const atmosphere = addPondAtmosphere(THREE, { scene, getTerrainHeight, reducedMotion, waterActors: wildlife.waterActors });

  const decor = addGardenDecor(THREE, { ...visualKit, camera, getTerrainHeight, obstacles, collision });

  const objectives = [
    { id: 'apples', title: 'Collect and deliver apples', total: orchard.appleTarget,
      get current() { return orchard.collectedApples; },
      get hint() { return orchard.deliveryHint; } },
    { id: 'fish', title: 'Feed the pond fish', hint: 'Find the fish feeder on the pond shore by the bridge.' },
    { id: 'cow-gate', title: 'Open the cow pen gate', hint: 'Walk up to the cow pen gate to open it.' },
    { id: 'cow', title: 'Greet a cow', hint: 'Walk inside the cow pen and approach a cow.' },
    { id: 'rabbits', title: 'Feed the rabbits',
      get hint() {
        if (rabbits.feeding) return 'Watch the rabbits gather at the feeding tray.';
        return rabbits.hasCarrots ? 'Take the carrots to the feeding tray beneath the hill.' :
          'Pick carrots from the patch at the foot of the small hill.';
      } },
    { id: 'chicken-gate', title: 'Open the chicken pen gate', hint: 'Walk up to the chicken pen gate to open it.' },
    { id: 'chicken', title: 'Make a chicken jump', hint: 'Walk inside the chicken pen and approach a chicken.' },
    { id: 'monkey', title: 'Meet the hanging monkey', hint: 'Walk toward the tree with a swaying tail in front of the wooden house.' },
    { id: 'house', title: 'Open the wooden house door', hint: 'Climb the porch steps and open the wooden house door.' },
    { id: 'bench', title: 'Sit on the porch bench', hint: 'Take a seat on the bench beside the house door.' },
    { id: 'cave', title: 'Discover the cave bats', hint: 'Approach either entrance to the rock cave behind the animal pens.' },
    { id: 'balloon', title: 'Take a balloon ride', get hint() { return balloon.flightHint; } },
  ];
  const missionStatus = {
    missions: objectives.map(objective => ({
      id: objective.id, title: objective.title, total: objective.total ?? 1,
      get current() { return objective.current ?? Number(this.complete); },
      get complete() { return completed.has(objective.id); },
    })),
    get inventory() { return rabbits.hasCarrots ? ['Carrots'] : []; },
    get hint() { return objectives.find(({ id }) => !completed.has(id))?.hint ?? ''; },
  };
  const collisionGrid=createCollisionGrid(obstacles,{cellSize:8,radius:Math.max(PLAYER_RADIUS,playerRadius)});
  const rabbitHill = createRabbitHillScene(THREE,{touch,signal,reducedMotion,playCue});
  // The visit owns the child scene for resource disposal, but it is rendered independently.
  scene.add(rabbitHill.scene);
  rabbitHill.scene.visible = false;
  const scenes = createGardenScenes(getTerrainHeight);
  scenes[0] = rabbitHill.config;
  return {
    obstacles,
    collisionGrid,
    guidedViewpoints: gardenViewpoints,
    interactiveScenes: scenes,
    tapTargets: [...rabbitHill.tapTargets, ...orchard.tapTargets, ...animals.tapTargets],
    dragTargets: [...rabbitHill.dragTargets, ...orchard.dragTargets],
    dropZones: [...rabbitHill.dropZones, ...orchard.dropZones],
    onInteractiveSceneChange(current) {
      const show = current?.id === 'rabbit-hill';
      if (!show && rabbitHill.scene.visible) rabbitHill.reset();
      rabbitHill.scene.visible = show;
    },
    get missionStatus() { return missionStatus; },
    getGroundHeight(x, z) {
      return Math.max(getTerrainHeight(x, z), bridgeDeckHeight(x, z));
    },
    blocksGround(x, z, radius, feet, from) {
      return blocksPondTravel(x, z, radius) || cave.blocks(x, z, radius) ||
        balloon.blocks(x, z, radius, feet) || orchard.blocks(x, z, radius, from) || rabbits.blocks(x, z, feet);
    },
    getCeilingHeight(x, z) { return Math.min(cave.ceiling(x, z), cabin.ceiling(x, z)); },
    animals,
    interactions: [...orchard.interactions, ...rabbits.interactions, pond.feedingSpot, cabin.door, cabin.bench, balloon.ride, decor.swing],
    update(dt, player) {
      animals.update(dt, player);
      birds.update(dt, player);
      wildlife.update(dt, player);
      panorama.update(dt);
      wind.update(dt);
      atmosphere.update(dt, player);
      decor.update(dt, player);
      orchard.update(dt);
      pond.update(dt);
      rabbits.update(dt, player);
      balloon.update(dt);
      cabin.update(dt, player);
      monkey.update(dt, player);
      cave.update(dt, player);
      for (const gate of gates) gate.update(dt, player);
    },
    // Camera is an observer, not a player. Preserve cosmetic distance gates
    // but do not trigger the legacy proximity missions or animal collisions.
    updateInteractiveScene(dt, observer, elapsed, current) {
      if (current?.id === 'rabbit-hill') { rabbitHill.update(dt); return; }
      animals.update(dt, null, observer);
      birds.update(dt, observer);
      wildlife.update(dt, observer);
      panorama.update(dt);
      wind.update(dt);
      atmosphere.update(dt, observer);
      decor.update(dt, observer);
      orchard.update(dt);
      pond.update(dt);
      rabbits.update(dt, null);
      balloon.update(dt);
      cabin.update(dt, null);
      monkey.update(dt, null);
      for (const gate of gates) gate.update(dt, null);
    },
    reset() {
      completed.clear();
      rabbitHill.reset();
      animals.reset();
      birds.reset();
      wildlife.reset();
      panorama.reset();
      wind.reset();
      atmosphere.reset();
      decor.reset();
      orchard.reset();
      pond.reset();
      rabbits.reset();
      balloon.reset();
      cave.reset();
      cabin.reset();
      monkey.reset();
      for (const gate of gates) gate.reset();
    },
    unload() {
      atmosphere.unload();
      decor.unload();
      wildlife.unload();
      birds.unload();
      balloon.unload();
      cave.unload();
    },
  };
}
