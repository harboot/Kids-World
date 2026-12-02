import { createCollisionGrid } from '../../core/collision-grid.js';
import { PLAYER_RADIUS } from '../../core/movement.js';
import { addClearanceOutline, clearanceMaterial } from './clearance.js';
import { buildBuildings } from './buildings.js';
import { decorateVillage } from './decorations.js';
import { buildFountain } from './fountain.js';
import { buildHarbor } from './harbor.js';
import { createVillageMissions } from './missions.js';
import { createScenery } from './scenery.js';
import { decorateShopInteriors } from './shop-interiors.js';
import { buildTerrain } from './terrain.js';
import { buildBystanders } from './villager.js';
import { metadata } from './metadata.js';
import { music } from './music.js';

export const arendelleVillage = {
  ...metadata,
  music,
  load: loadVillage,
};

export default arendelleVillage;

function loadVillage({ THREE, scene, viewmodel, hud, signal, touch, reducedMotion = () => false,
  playCue = () => {}, isLevelComplete = () => false, completeLevel = () => {}, notify = () => {} }) {
  const sky = 0xc4dedc;
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, 28, 105);
  scene.add(new THREE.HemisphereLight(0xffebd2, 0x8d9474, 1.55));
  const sun = new THREE.DirectionalLight(0xffe5b3, 2.05);
  sun.position.set(-43, 34, 25);
  sun.target.position.set(-5, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(touch ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 43, bottom: -43, near: 1, far: 117 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.055;
  scene.add(sun, sun.target);

  const obstacles = [];
  const kit = createScenery(THREE, scene, hud?.ownerDocument, obstacles);
  const terrain = buildTerrain(THREE, scene, kit);
  const { clock, lookout, balcony, shops } = buildBuildings(kit, terrain.getGroundHeight);
  decorateShopInteriors(kit, shops);
  decorateVillage(kit, terrain.getGroundHeight);
  const harbor = buildHarbor(THREE, scene, kit);
  let elapsed = 0;
  const isActive = () => !signal?.aborted;
  const outlineMaterial = clearanceMaterial(THREE);
  function mark(label, footprint, elevation = terrain.getGroundHeight(footprint.x, footprint.z)) {
    return addClearanceOutline(THREE, scene, label, footprint, outlineMaterial, elevation);
  }
  const fountain = buildFountain(THREE, kit, mark, isActive);
  const missions = createVillageMissions({
    THREE, scene, viewmodel, kit, terrain: { ...terrain, obstacles }, clock, lookout, shops, harbor, mark, isActive, notify, playCue,
  }, { id: arendelleVillage.id, isLevelComplete, completeLevel });
  const poseBystanders = buildBystanders(kit, terrain.getGroundHeight, {obstacles, blocksGround:terrain.blocksGround});
  const interactions = [fountain.interaction, ...missions.interactions];
  kit.finish();
  const collisionGrid = createCollisionGrid(obstacles, {cellSize:8, radius:PLAYER_RADIUS});
  const villageColliders = scene.children.filter(actor => actor.userData.villageColliderHeight);
  // Keep NPC blocking separate from the height-based obstacle solver: NPCs
  // must not become walkable surfaces and players must be able to escape overlap.
  const actors = villageColliders.map(actor => ({
    actor, dynamicCollision: true,
    get left() { return actor.position.x - .27; },
    get right() { return actor.position.x + .27; },
    get front() { return actor.position.z - .27; },
    get back() { return actor.position.z + .27; },
  }));
  const actorGrid = createCollisionGrid(actors, {cellSize:8, radius:PLAYER_RADIUS});
  function blocksVillager(x, z, radius, feet, from) {
    const reach = (radius + 0.27) ** 2;
    const candidates = radius <= PLAYER_RADIUS ? actorGrid.query(x,z) : actors;
    return candidates.some(({actor}) => {
      const { x: ax, y: base, z: az } = actor.position;
      if (feet >= base + actor.userData.villageColliderHeight || feet + 1.47 <= base) return false;
      const target = (x - ax) ** 2 + (z - az) ** 2;
      if (!from) return target < reach;
      const previous = (from.x - ax) ** 2 + (from.z - az) ** 2;
      return target < reach && (previous >= reach || target <= previous);
    });
  }

  return {
    getGroundHeight(x, z, feet) {
      return lookout.surface(x, z, feet) ?? balcony.surface(x, z, feet) ?? terrain.getGroundHeight(x, z);
    },
    blocksGround(x, z, radius, feet = 0, from) {
      if (terrain.blocksGround(x, z, radius) || missions.blocksGround(x, z, feet) ||
          blocksVillager(x, z, radius, feet, from)) return true;
      return Boolean(from && (lookout.blocks(x, z, radius, feet, from) || balcony.blocks(x, z, radius, feet, from)));
    },
    obstacles,
    collisionGrid,
    interactions,
    get missionStatus() { return missions.missionStatus; },
    reset() {
      elapsed = 0;
      harbor.pose(0);
      poseBystanders(0, true, 0, undefined, true);
      fountain.reset();
      missions.reset();
      actorGrid.refreshDynamic();
    },
    update(dt, player, frameElapsed = dt) {
      if (!isActive()) return;
      const still = reducedMotion();
      if (!still) elapsed += dt;
      harbor.pose(still ? 0 : elapsed);
      poseBystanders(elapsed, still, dt, player);
      fountain.update(elapsed, still);
      missions.update(dt, player, elapsed, still, frameElapsed);
      actorGrid.refreshDynamic();
    },
  };
}
