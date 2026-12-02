import { createCollisionGrid } from '../../core/collision-grid.js';
import { PLAYER_RADIUS } from '../../core/movement.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { createCastleActivities } from './activities.js';
import { buildDecorations } from './decorations.js';
import { buildPalace, createPalaceBuilder } from './palace.js';
import { blocksSummitEdge, buildSummit } from './summit.js';
import { metadata } from './metadata.js';
import { music } from './music.js';
import { buildCastleNpcs } from './npcs.js';
import { buildSnowTerrace } from './snow-terrace.js';
import { buildRoyalMissions } from './royal-missions.js';
import { buildIceCurse } from './ice-curse.js';

const ID = metadata.id;
const completionCue = [
  [66, { duration: 0.34, level: 0.13 }, 1.1],
  [73, { duration: 0.33, level: 0.14 }, 1.25],
  [78, { duration: 0.52, level: 0.15 }, 1.42],
  [90, { duration: 0.66, level: 0.085 }, 1.48],
];

export const frozenCastle = {
  ...metadata,
  music,
  load: loadCastle,
};

export default frozenCastle;

function loadCastle({ THREE, scene, hud, signal, playCue = () => {}, reducedMotion = () => false,
  isPlayerGrounded = () => true, isLevelComplete = () => false, completeLevel = () => {}, notify }) {
  const obstacles = [];
  const builder = createPalaceBuilder(THREE, scene, obstacles);
  buildPalace(THREE, scene, builder, hud?.ownerDocument);
  buildSummit(THREE, scene, builder);

  let released = false;
  let recorded = isLevelComplete(ID);
  let elapsed = 0;
  let celebration = 0;

  let curse;
  const isActive = () => !released && !signal?.aborted;
  const canInteract = () => isActive() && !curse?.frozen;
  const snowTerrace = buildSnowTerrace(THREE, builder, { isActive: canInteract, reducedMotion });
  const activity = createCastleActivities(THREE, builder, hud?.ownerDocument, {
    playCue, reducedMotion, isPlayerGrounded, isActive: canInteract, onMissionComplete,
  });
  const royal = buildRoyalMissions(THREE, builder, {
    playCue, reducedMotion, isActive: canInteract, onMissionComplete,
    stairsComplete: () => activity.missions.stairs,
  });
  const npcs = buildCastleNpcs(THREE, builder, {
    canTransform: () => canInteract() && !royal.throneOccupied, playCue, reducedMotion,
  });
  const { throneInteraction, droplets, aurora, poseChandelier, resetChandelier, wallOrnaments } = buildDecorations(
    THREE, builder, reducedMotion, royal.setThroneOccupied, canInteract,
  );
  curse = buildIceCurse(THREE, scene, builder, npcs, { isActive, reducedMotion, playCue, notify });
  builder.batchArchitecture();
  const collisionGrid = createCollisionGrid(obstacles, {cellSize:8, radius:PLAYER_RADIUS});
  const poseDroplets = createAnimationDistanceGate();

  const missionStatus = {
    missions: [...activity.missionStatus.missions, ...royal.missionStatus.missions],
    get hint() { return curse.frozen ? curse.hint : activity.missionStatus.hint || royal.missionStatus.hint; },
  };

  function onMissionComplete() {
    if (!missionStatus.missions.every(mission => mission.complete)) return;
    if (!recorded && !isLevelComplete(ID)) completeLevel(ID);
    recorded = true;
    celebration = 2.4;
    playCue(completionCue);
    pose(0);
    notify?.('Castle Magic Restored! Frozen Castle complete!');
  }
  const throne = {
    ...throneInteraction,
    get active() { return canInteract(); },
    act(context) { if (canInteract()) throneInteraction.act(context); },
  };

  function pose(dt, player) {
    const still = reducedMotion();
    if (!still) elapsed += dt;
    poseChandelier(dt, still);
    wallOrnaments.update(dt);
    npcs.update(dt, elapsed, still, royal.throneOccupied, royal.bellRinging, player);
    curse.poseCast(still);
    const shimmer = celebration > 0 ? (still ? 0.5 : (0.55 + 0.38 * Math.cos(celebration * 9)) * celebration / 2.4) : 0;

    aurora.visible = activity.missions.melody;
    aurora.position.y = 7.8 + (still ? 0 : Math.sin(elapsed * 0.68) * 0.23);
    aurora.children[0].material.opacity = 0.32 + shimmer * 0.5 + (still ? 0 : Math.sin(elapsed * 1.4) * 0.075);
    if (poseDroplets(dt, player, droplets.position, still)) droplets.children.forEach((droplet, i) => {
      droplet.position.y = 1.12 + (still ? 0 : Math.sin(elapsed * 1.8 + i * 0.68) * 0.18);
    });
  }

  function reset() {
    elapsed = 0;
    celebration = 0;
    resetChandelier();
    wallOrnaments.reset();
    activity.reset();
    royal.reset();
    snowTerrace.reset();
    curse.reset();
    npcs.reset();
    pose(0);
  }

  return {
    obstacles,
    collisionGrid,
    interactions: [...activity.interactions, throne, ...royal.interactions, snowTerrace.interaction, npcs.interaction, curse.interaction, wallOrnaments.interaction],
    blocksGround(x, z, radius, feet, from) {
      return blocksSummitEdge(x, z, radius) || activity.staircase.blocksGround(x, z, radius, feet, from);
    },
    getGroundHeight: activity.staircase.getGroundHeight,
    missionStatus,
    reset,
    update(dt, player) {
      if (!isActive()) return;
      celebration = Math.max(0, celebration - dt);
      curse.update(dt, player);
      activity.update(dt, curse.frozen ? undefined : player);
      royal.update(dt);
      snowTerrace.update(dt);
      pose(dt, player);
    },
    unload() {
      released = true;
      reset();
    },
  };
}
