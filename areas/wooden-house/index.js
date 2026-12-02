import { createCollisionGrid } from '../../core/collision-grid.js';
import { PLAYER_RADIUS } from '../../core/movement.js';
import { buildGarden, buildFrontDoor, buildTreeHouse, buildDogHouse } from './garden.js';
import { addCleaningSparkles, createCleaningMissions } from './cleaning.js';
import { buildFamily } from './family.js';
import { buildFurniture } from './furniture.js';
import { buildInterior, createHouseBuilder } from './interior.js';
import { BACK, FRONT, SIDE, UPSTAIRS, YARD, outsideFrontGarden, buildUpperFloor, houseCeiling, houseGround, upstairsBlockers } from './layout.js';
import { metadata } from './metadata.js';
import { buildNeighborhoodAtmosphere, buildOutdoorShadows, buildNeighborhoodTraffic, buildNeighborhoodResidents } from './neighborhood.js';
import { music } from './music.js';
import { furnishUpperHall } from './upstairs-decor.js';

const ID = metadata.id;

export const woodenHouse = {
  ...metadata,
  music,
  load: loadHouse,
};

export default woodenHouse;

function loadHouse({ THREE, scene, camera, viewmodel, signal, playCue = () => {}, reducedMotion = () => false, completeLevel, notify }) {
  const obstacles = [];
  const upper = upstairsBlockers();
  const builder = createHouseBuilder(THREE, scene, obstacles, upper);
  buildInterior(THREE, scene, builder);
  const atmosphere=buildNeighborhoodAtmosphere(THREE,scene,{reducedMotion});
  buildUpperFloor(builder);
  const door=buildFrontDoor(scene,builder);
  const flowers=buildGarden(THREE,scene,builder);
  buildOutdoorShadows(THREE,scene);
  const traffic=buildNeighborhoodTraffic(THREE,scene,builder,{reducedMotion});
  const residents=buildNeighborhoodResidents(THREE,scene,builder,{reducedMotion});
  const treeHouse=buildTreeHouse(THREE,scene,builder,{reducedMotion});
  const dogHouse=buildDogHouse(THREE,scene,builder,{obstacles,treeHouse,reducedMotion});
  furnishUpperHall(THREE, scene, builder);
  const activities={interactions:[],updates:[],resets:[],blockers:[],playCue,reducedMotion};
  const [bed, dishes, painting, tv, toys] = buildFurniture(THREE, scene, builder, activities);
  const family = buildFamily(scene, builder,{camera,viewmodel});
  const { mother, table, father, wake, girl } = family.tasks;
  bed.ready = () => family.awake;
  const models = [mother, dishes, table, father, flowers, painting, tv, wake, bed, toys, girl];
  for (const model of models) {
    const approach = model.approach;
    model.approach = player => (model.outdoor?player.z>FRONT&&player.z<YARD.front&&Math.abs(player.x)<YARD.right:Math.abs(player.x)<SIDE&&player.z>BACK&&player.z<FRONT) &&
      (!approach || approach(player));
  }
  builder.batchArchitecture();
  const sparkles = addCleaningSparkles(THREE, scene);
  const cleaning = createCleaningMissions(THREE, scene, models, {
    playCue, reducedMotion, signal,
    celebrate(finalTask) {
      completeLevel?.(ID);
      sparkles.show(finalTask, reducedMotion());
      notify?.('Great job helping the whole family!');
    },
  });

  const collisionGrid=createCollisionGrid(obstacles,{cellSize:8,radius:PLAYER_RADIUS});
  return {
    obstacles,
    collisionGrid,
    getGroundHeight(x,z,feet){return treeHouse.ground(x,z)??houseGround(x,z,feet);},
    getCeilingHeight(x,z,feet){return treeHouse.ceiling(x,z)??houseCeiling(x,z,feet);},
    blocksGround(x, z, radius = .34, feet = 0) {
      return outsideFrontGarden(x,z,radius)||
        door.blocks(x,z,radius,feet)||upper.blocks(x,z,feet)||cleaning.blocksGround(x,z,feet)||
        treeHouse.blocks(x,z,radius,feet)||activities.blockers.some(block=>block(x,z,radius,feet));
    },
    interactions: [...cleaning.interactions,...activities.interactions,...treeHouse.interactions],
    get missionStatus() { return cleaning.missionStatus; },
    reset() {
      cleaning.reset();
      family.reset();
      door.reset();
      treeHouse.reset();
      dogHouse.reset();
      atmosphere.reset();
      traffic.reset();
      residents.reset();
      activities.resets.forEach(reset=>reset());
      sparkles.hide();
    },
    update(dt, position) {
      door.update(dt,position,reducedMotion());
      sparkles.update(dt, reducedMotion());
      cleaning.update(dt, position);
      family.update(dt, reducedMotion(),position);
      activities.updates.forEach(update=>update(dt,position));
      treeHouse.update(dt,position);
      dogHouse.update(dt,position);
      atmosphere.update(dt,position);
      traffic.update(dt,position);
      residents.update(dt,position);
    },
    unload() {
      dogHouse.reset();
      treeHouse.reset();
      activities.resets.forEach(reset=>reset());
      family.reset();
      cleaning.reset();
      sparkles.hide();
    },
  };
}
