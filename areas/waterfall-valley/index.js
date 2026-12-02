import { createCollisionGrid } from '../../core/collision-grid.js';
import { PLAYER_RADIUS } from '../../core/movement.js';
import { EYE_HEIGHT } from '../../core/player.js';
import { addBoat } from './boat.js';
import { addCaverns } from './caverns.js';
import { createCampfire } from './campfire.js';
import { createMinePower } from './mine-power.js';
import { createValleyMissions } from './missions.js';
import { addValleyCharacters } from './characters.js';
import { detailsBlock } from './detail-kit.js';
import { addMineDetails } from './mine-details.js';
import { addOutdoorDetails } from './outdoor-details.js';
import { addValleyWildlife } from './wildlife.js';
import { CLIFF_Z, LAKE_LEVEL, X_MIN, bedrockHeight, cliffRelief, heightGrid, hikingTrail, lakeDistance, nearest, riverCenter,
  riverLevel, riverWidth, smooth, terrainHeight, valleyWall, westTrail } from './landform.js';
import { metadata } from './metadata.js';
import { addLift } from './lift.js';
import { aditEntryZ, aditOpening } from './lift-layout.js';
import { createMineLayout, lakeBasin, mineLake } from './mine-layout.js';
import { addForest, addLandforms } from './outdoors.js';
import { addFootbridge, addRailway, createTimberKit } from './structures.js';
import { addTrain } from './train.js';
import { addWater } from './water.js';

// Preserve the circular narrow phase and arbitrary caller radius (boat/player).
// Larger-than-indexed queries conservatively use the original full list.
export function collisionIndex(items, maxRadius = PLAYER_RADIUS) {
  const entries = items.map(item => ({
    item, staticCollision: true,
    left: item.x-item.radius, right: item.x+item.radius,
    front: item.z-item.radius, back: item.z+item.radius,
  }));
  const grid = createCollisionGrid(entries,{cellSize:8,radius:maxRadius});
  return (x,z,radius) => (radius<=maxRadius?grid.query(x,z):entries)
    .some(({item}) => (item.x-x)**2+(item.z-z)**2 < (item.radius+radius)**2);
}

export default {
  ...metadata,
  load({ THREE, scene, viewmodel, camera, hud, touch = false, reducedMotion = () => false,
    carryPlayer = () => {}, notify = () => {}, completeLevel = () => {}, isLevelComplete = () => false }) {
    scene.background = new THREE.Color(0x65b7eb);
    scene.fog = new THREE.Fog(0x9fcce1, 57, 147);
    const sky = new THREE.HemisphereLight(0xd0ebff, 0x6f7650, 1.46);
    const sun = new THREE.DirectionalLight(0xffe5b7, 2.17);
    sun.position.set(-43, 68, 35);
    scene.add(sky, sun);

    const terrain = heightGrid(X_MIN, 72, CLIFF_Z, 88, terrainHeight);
    const mine = createMineLayout(THREE);
    const bedrock = heightGrid(X_MIN, 72, -88, CLIFF_Z, (x, z) => {
      const cap = bedrockHeight(x, z);
      const cover = (1 - smooth(-2.8, -0.4, -mine.opening.sample(x, z))) * smooth(CLIFF_Z, -27, z);
      return cover > 0 ? Math.max(cap, mine.ceiling.sample(x, z) + 1.65 * cover) : cap;
    });
    const kit = createTimberKit(THREE, scene);
    const bridge = (x, z, xx, zz, width) => addFootbridge(THREE, kit, terrain.sample,
      [x, z, terrain.sample(x, z)], [xx, zz, terrain.sample(xx, zz)], width);
    const bridges = [bridge(-36, -18, -14, -18, 3.25), bridge(-5, 46, 13, 46, 3.55)];
    const mineStart = scene.children.length;
    const railKit = createTimberKit(THREE, scene);
    const railroad = addRailway(THREE, scene, mine, railKit);
    railKit.finish();
    const lift = addLift({ THREE, scene, mine, carryPlayer });
    const { outcrops, rockSurfaces } = addCaverns(THREE, scene, mine, [...railroad.lamps, ...lift.lamps], railroad);
    const mineObjects = scene.children.slice(mineStart);
    addLandforms(THREE, scene, terrain, bedrock, mine);
    const { obstacles: trees, waterRocks } = addForest(THREE, scene, terrain, bedrock, bridges);
    const animateWater = addWater(THREE, scene, terrain, touch);
    kit.finish();

    const document = hud?.ownerDocument;
    const anchors = new Map();
    function register(id, object, [x, z], elevation) {
      if (anchors.has(id)) throw new Error('Duplicate valley landmark ' + id);
      if (object) object.userData.landmarkId = id;
      anchors.set(id, { object, x, z, elevation });
    }
    const outdoor = addOutdoorDetails({ THREE, scene, terrain, document, register });
    const detailStart = scene.children.length;
    const underground = addMineDetails({ THREE, scene, mine, document, register });
    mineObjects.push(...scene.children.slice(detailStart));
    const outdoorDecks = [...bridges, ...outdoor.decks];

    const edgeRock = (x, z) => valleyWall(x, z) > 4.8
      && Math.min(nearest(hikingTrail, x, z).offset, nearest(westTrail, x, z).offset) > 4;
    const outsideObstacles = collisionIndex(trees);
    const insideObstacles = collisionIndex([...outcrops, ...railroad.posts]);
    const waterObstacles = collisionIndex(waterRocks);
    for (const platform of railroad.platforms) platform.staticCollision = true;
    const collisionGrid = createCollisionGrid(railroad.platforms,{cellSize:8,radius:PLAYER_RADIUS});
    const world = { obstacles: railroad.platforms, collisionGrid, getGroundHeight, getCeilingHeight, blocksGround };
    const rideContext = { THREE, scene, camera, world, reducedMotion, notify };
    const trainStart = scene.children.length;
    const train = addTrain({ ...rideContext, mine });
    mineObjects.push(...scene.children.slice(trainStart));
    const boat = addBoat({ ...rideContext, terrain, waterObstacles, bridges: [...bridges, ...outdoor.waterStructures] });
    const characters = addValleyCharacters({ THREE, scene, ground: terrain.sample, reducedMotion,
      deckHeight: (x, z) => getGroundHeight(x, z) });
    let wildlife;
    wildlife = addValleyWildlife({ THREE, scene, terrain, mine, world, reducedMotion, touch, register });
    const landmarks = Object.freeze(Object.fromEntries([...anchors].map(([id, { object, x, z, elevation }]) => {
      const approach = Object.freeze({ x, z, y: elevation ?? getGroundHeight(x, z) });
      const position = object ? Object.freeze({ x: object.position.x, y: object.position.y, z: object.position.z }) : approach;
      return [id, Object.freeze({ id, object, position, approach })];
    })));
    const campfire=createCampfire({ THREE,scene,hearth:landmarks.campfire.object,sky,sun,reducedMotion,touch });
    const power=createMinePower({ THREE,scene,mine,generator:landmarks['mine-generator'].object,rockSurfaces,mineObjects,reducedMotion });
    const missions=createValleyMissions({
      THREE,scene,viewmodel,camera,mine,landmarks,characters,wildlife,veins:underground.veins,basket:outdoor.basket,
      boat,train,campfire,power,getGroundHeight,getCeilingHeight,notify,reducedMotion,touch,completeLevel,isLevelComplete,areaId:metadata.id,
    });

    function caveBridge(x, z, margin = 0) {
      const span = mine.bridgeSpan(x, z);
      return span && span.offset <= railroad.deckHalfWidth - margin ? railroad.deckHeight(x, z) : undefined;
    }

    function inAdit(x, z, feet) {
      return x >= 0 && x <= 36 && z >= -64 && z <= -26
        && feet < mine.adit.ceiling.sample(x, z) - 0.45 && mine.adit.opening.sample(x, z) > 0;
    }

    function getCeilingHeight(x, z, feet) {
      if (lift.inside(x, z)) return mine.ceiling.sample(x, z);
      if (inAdit(x, z, feet)) return mine.adit.ceiling.sample(x, z);
      return z < CLIFF_Z && mine.opening.sample(x, z) >= 0 ? mine.ceiling.sample(x, z) : Infinity;
    }

    function getGroundHeight(x, z, feet) {
      if (z < CLIFF_Z) {
        if (lift.inside(x, z)) return lift.height;
        if (inAdit(x, z, feet)) return mine.adit.floor.sample(x, z);
        let elevation = Math.max(mine.floor.sample(x, z), caveBridge(x, z) ?? -Infinity);
        for (const deck of underground.decks) elevation = Math.max(elevation, deck.surface(x, z) ?? -Infinity);
        return elevation;
      }
      let height = terrain.sample(x, z);
      for (const bridge of outdoorDecks) height = Math.max(height, bridge.surface(x, z) ?? -Infinity);
      return height;
    }

    function blocksGround(x, z, radius, feet, from, ignoreTrain = false, ignoreDeer = false) {
      if (z < CLIFF_Z) {
        if (lift.blocks(x, z, radius, feet, from)) return true;
        if (!ignoreTrain && train.blocks(x, z, radius, feet)) return true;
        if (lift.inside(x, z)) return false;
        if (inAdit(x, z, feet)) return mine.adit.opening.sample(x, z) <= radius;
        if (detailsBlock(underground.collision, x, z, radius, feet)) return true;
        for (const deck of underground.decks) {
          if (deck.railing(x, z, radius)) return true;
          const elevation = deck.surface(x, z, radius);
          if (elevation !== undefined && feet >= elevation - 0.26) return false;
        }
        if (from && inAdit(from.x, from.z, feet) && x >= 0) return true;
        // The western throat crosses the boundary of two matching cave meshes.
        const atThroat = x <= 0 && x >= -0.8 && Math.abs(z - aditEntryZ) < 3.8 && aditOpening(x, z) > radius;
        if ((!atThroat && mine.opening.sample(x, z) <= radius * 1.08) || insideObstacles(x, z, radius)) return true;
        const deck = caveBridge(x, z, radius);
        if (deck !== undefined && feet >= deck - 0.3) return false;
        const span = mine.bridgeSpan(x, z);
        if (span && Math.abs(span.offset - railroad.deckHalfWidth) < radius + 0.1 && feet >= span.y - 0.27) return true;
        return lakeBasin(x, z) < 1.16 && mine.floor.sample(x, z) < mineLake.y - 0.42;
      }
      if (z - CLIFF_Z < radius + cliffRelief(x) * 1.04 && mine.opening.sample(x, CLIFF_Z) <= radius) return true;
      if ((!ignoreDeer && wildlife?.blocksDeer(x,z,radius,feet,from)) || edgeRock(x, z) || outsideObstacles(x, z, radius) || boat.blocks(x, z, radius, feet)
        || detailsBlock(outdoor.collision, x, z, radius, feet)) return true;
      for (const bridge of outdoorDecks) {
        if (bridge.railing(x, z, radius)) return true;
        if (bridge.surface(x, z, radius) !== undefined) return false;
      }
      const y = terrain.sample(x, z);
      if (lakeDistance(x, z) < 1.13 && y < LAKE_LEVEL - 0.39) return true;
      return z > 20 && Math.abs(x - riverCenter(z)) < riverWidth(z) * 1.35 && y < riverLevel(z) - 0.37;
    }

    let time = 0;
    return {
      ...world,
      interactions: [...train.interactions, ...boat.interactions, ...lift.interactions, ...missions.interactions],
      missionStatus: missions.missionStatus,
      landmarks,
      droneView: { center: { x: 0, z: -5 }, width: 144, depth: 166 },
      reset() {
        train.reset();
        boat.reset();
        lift.reset();
        characters.reset();
        wildlife.reset();
        time = 0;
        animateWater(time);
        campfire.reset();
        power.reset();
        missions.reset();
      },
      unload() {
        train.cancel();
        boat.cancel();
        missions.unload();
        campfire.reset();
      },
      update(dt, player, elapsed = dt) {
        lift.update(dt, player);
        boat.update(elapsed);
        characters.update(dt, player);
        wildlife.update(dt, player);
        if (!reducedMotion()) {
          time = (time + elapsed) % 1200;
          animateWater(time);
        }
        const inside = player ? smooth(CLIFF_Z - 2, CLIFF_Z - 15, player.z)
          * (1 - smooth(0, 2.5, player.y - EYE_HEIGHT - mine.ceiling.sample(player.x, player.z))) : 0;
        campfire.update(dt,inside,player);
        power.update(dt);
        missions.update(dt,player,inside>0.62);
      },
    };
  },
};
