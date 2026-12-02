import { createCollisionGrid } from '../../core/collision-grid.js';
import { PLAYER_RADIUS } from '../../core/movement.js';
import { buildBuildings } from './buildings.js';
import { buildDecorations } from './decorations.js';
import { buildHelicopter } from './helicopter.js';
import { buildMissionProps } from './mission-props.js';
import { createMissions } from './missions.js';
import { buildPerimeter } from './perimeter.js';
import { buildRoads } from './roads.js';
import { createScenery } from './scenery.js';
import { buildSoldiers } from './soldiers.js';
import { buildAmbientPatrols } from './ambient-patrols.js';
import { buildDroneDocking } from './drone-docking.js';
import { createActorBarriers } from './actor-barriers.js';
import { buildSupplyForklift } from './supply-forklift.js';
import { buildPassingAircraft } from './passing-aircraft.js';
import { buildRobotMaintenance } from './robot-maintenance.js';
import { buildTitanWorkers } from './titan-workers.js';
import { buildFieldHospital } from './field-hospital.js';
import { buildHeadquartersCrew } from './headquarters-crew.js';
import { buildHeadquartersHologram } from './headquarters-hologram.js';
import { buildHeadquartersDoor } from './headquarters-door.js';
import { buildExteriorUtilities } from './exterior-utilities.js';
import { buildTerrain } from './terrain.js';
import { buildVehicles } from './vehicles.js';
import { createTankDriving } from './tank-driving.js';
import { createJeepDriving } from './jeep.js';
import { buildTankCourse } from './tank-course.js';
import { buildObservationProps } from './observation-props.js';
import { buildGenerator } from './generator.js';
import { buildEnergyReactor } from './energy-reactor.js';
import { buildAutomatedArms } from './automated-arms.js';
import { buildRobotHangar } from './robot-hangar.js';
import { metadata } from './metadata.js';
import { music } from './music.js';
import { createNightLighting, setNightEnvironment } from './lighting.js';

export const militaryBase = {
  ...metadata,
  music,
  load({ THREE, scene, camera, hud, playerRadius, touch, reducedMotion = () => false,
    carryPlayer = () => {}, playCue = () => {}, notify = () => {}, completeLevel = () => {}, isLevelComplete = () => false }) {
    const nightSky = setNightEnvironment(THREE, scene, touch);

    const document = hud?.ownerDocument;
    const kit = createScenery(THREE, scene, document, playerRadius);
    const moving = kit.movingParts();
    const actors = createActorBarriers(THREE);
    const actorRadius = Math.max(PLAYER_RADIUS, playerRadius ?? PLAYER_RADIUS);
    buildTerrain(kit);
    buildRoads(kit);
    buildBuildings(kit);
    const generator = buildGenerator(kit, moving);
    const hasPower=()=>generator.powered;
    const headquartersDoor=buildHeadquartersDoor(kit,moving,{reducedMotion,hasPower,notify});
    const fieldHospital = buildFieldHospital(kit, moving, actors, {reducedMotion,hasPower,notify});
    const robotMaintenance = buildRobotMaintenance(kit, moving, actors);
    const hangar = buildRobotHangar(kit, moving, { camera, reducedMotion, carryPlayer, notify });
    const titanWorkers = buildTitanWorkers(kit, moving, actors);
    const automatedArms=buildAutomatedArms(kit,moving,generator);
    const hologram=buildHeadquartersHologram(kit);
    const headquartersCrew = buildHeadquartersCrew(kit,moving,actors,hologram);
    const traversal = buildPerimeter(kit);
    const { repair: tank, drivable, drivableJeep } = buildVehicles(kit, moving);
    const vehicleOptions = { THREE, camera, obstacles: kit.obstacles, traversal,
      width: metadata.width, depth: metadata.depth, reducedMotion, playCue, notify };
    const driving = createTankDriving({ ...vehicleOptions, model: drivable, canBoard: () => !jeepDriving.active });
    const jeepDriving = createJeepDriving({ ...vehicleOptions, model: drivableJeep, canBoard: () => !driving.active });
    const course = buildTankCourse(kit);
    const observation = buildObservationProps(kit,moving);
    const helicopter = buildHelicopter(kit, moving, document);
    const { radarHeads, poseFlag } = buildDecorations(kit, moving, document);
    const props = buildMissionProps(kit, moving);
    buildExteriorUtilities(kit);
    const docking=buildDroneDocking(kit,moving);
    const soldiers = buildSoldiers(kit, moving, actors, actorRadius);
    const ambientPatrols = buildAmbientPatrols(kit, moving, actors, actorRadius,docking);
    const missions = createMissions({
      THREE, camera, props, radarHeads, tank, helicopter, soldiers, reducedMotion, playCue, notify,
      completeLevel, isLevelComplete, course, driving, jeepDriving, observation, generator, hologram,
    });
    const lighting = createNightLighting({ kit, moving, props, missions, generator, tank: drivable, driving, jeep: drivableJeep, jeepDriving });
    const forklift = buildSupplyForklift(kit, moving, actors, actorRadius);
    const passingAircraft = buildPassingAircraft(kit);
    const energyReactor=buildEnergyReactor(kit,moving,generator);
    soldiers.addJoggers();
    actors.sync();
    kit.finish();
    moving.build();
    const collisionGrid = createCollisionGrid(kit.obstacles, {cellSize:8, radius:Math.max(PLAYER_RADIUS, playerRadius ?? PLAYER_RADIUS)});
    lighting.update(metadata.spawn);

    let time = 0;
    return {
      ...traversal,
      getGroundHeight(x,z,feet) { return hangar.getGroundHeight(x,z,feet) ?? traversal.getGroundHeight(x,z,feet); },
      blocksGround(x,z,radius,feet,from) { return hangar.blocksGround(x,z,radius,feet,from) || traversal.blocksGround(x,z,radius,feet,from) || actors.blocks(x,z,radius,feet,from); },
      obstacles: kit.obstacles,
      collisionGrid,
      droneView: { center: { x: 0, z: 2 }, width: 163, depth: 155 },
      interactions: [...missions.interactions, ...driving.interactions, ...jeepDriving.interactions, ...hangar.interactions],
      missionStatus: missions.missionStatus,
      unload() { driving.cancel(); jeepDriving.cancel(); missions.unload(); },
      reset() {
        time = 0;
        hangar.reset();
        driving.reset();
        jeepDriving.reset();
        missions.reset();
        soldiers.reset();
        poseFlag(0);
        ambientPatrols.update(0);
        observation.update(0);
        forklift.reset();
        passingAircraft.update(0);
        nightSky.update(0);
        robotMaintenance.update(0);
        titanWorkers.update(0);
        fieldHospital.reset();
        headquartersCrew.update(0);
        headquartersDoor.reset();
        energyReactor.update(0,reducedMotion());
        automatedArms.update(0,undefined,reducedMotion(),true);
        soldiers.update(0, 0);
        actors.sync();
        lighting.update(metadata.spawn);
        moving.update();
        collisionGrid.refreshDynamic();
      },
      update(dt, position) {
        if (!reducedMotion()) {
          time += dt;
          poseFlag(time);
          ambientPatrols.update(time, position ?? camera?.position);
          observation.update(time);
          forklift.update(dt, position ?? camera?.position);
          passingAircraft.update(time);
          nightSky.update(time);
        }
        hangar.update(dt, position);
        missions.update(dt, position);
        soldiers.update(time, dt, missions.viewPosition ?? position, position ?? camera?.position);
        robotMaintenance.update(time, dt, missions.viewPosition ?? position);
        titanWorkers.update(time, dt, missions.viewPosition ?? position ?? camera?.position, reducedMotion());
        fieldHospital.update(time,dt,position ?? camera?.position,missions.viewPosition ?? position);
        headquartersCrew.update(time,dt,missions.viewPosition ?? position ?? camera?.position);
        headquartersDoor.update(dt,position ?? camera?.position);
        energyReactor.update(time,reducedMotion());
        automatedArms.update(dt,missions.viewPosition ?? position ?? camera?.position,reducedMotion());
        actors.sync();
        lighting.update(missions.viewPosition ?? position ?? camera?.position ?? metadata.spawn,time);
        moving.update();
        collisionGrid.refreshDynamic();
      },
    };
  },
};

export default militaryBase;
