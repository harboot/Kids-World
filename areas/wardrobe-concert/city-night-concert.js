import { createSceneTemplate } from '../../core/scene-template.js';
import { createCityNightStreet } from './city-night-street.js';
import { createCityNightAudience } from './city-night-audience.js';
import { createCityNightPublic } from './city-night-public.js';
import { createCityNightLighting } from './city-night-lighting.js';
import { cityStageLayout, createCityNightStage } from './city-night-stage.js';
import { addPerformer, performers } from './performers.js';
import { createConcertPerformance } from './concert-performance.js';
import { concertCues, showMusic } from './concert-audio.js';

// Independent outdoor show. Use the exact same wardrobe data, rig and
// choreography as the indoor concert without importing its placement game.
export function createCityNightConcert(context, descriptor, outfits = new Map()) {
  const { THREE, scene } = context;
  const street = createCityNightStreet(context);
  const stage = createCityNightStage(context, performers);
  const lighting = createCityNightLighting(context, street, stage);
  const audience = createCityNightAudience(context);
  const publicPeople = createCityNightPublic(context);

  // Soft frontal fill keeps faces legible under the moving colored spots.
  const fill = new THREE.DirectionalLight(0xffe5ed, 1.0);
  fill.position.set(-2,4,6);
  fill.name = 'Outdoor performer fill';
  scene.add(fill);

  const actors = performers.map((performer, i) => {
    const slot = cityStageLayout.slots[i];
    const actor = addPerformer(THREE, scene, performer, slot.x, outfits.get(performer.id));
    const placement = actor.character.root.parent;
    placement.position.y = cityStageLayout.y + .012;
    placement.position.z = slot.z;
    return actor;
  });
  const cue = id => context.playCue?.(concertCues[id]);
  const performance = createConcertPerformance(actors, performers, descriptor.id, context.reducedMotion, cue);

  return createSceneTemplate({
    ...descriptor, renderScene: scene, ground: () => 0,
    // Closer, near-audience height framing keeps the full cast readable while
    // retaining the deep city backdrop and space at the edges for future crowds.
    position: [0, 2.75, 8.8], target: [0, 1.75, -1.0],
    framing: { verticalFov: 41, minVerticalFov: 38, fitNarrow: true, photoMagnification: 1.16 },
  }).complete({
    tutorial: false, tapGuide: false,
    music: showMusic,
    tapTargets: performance.tapTargets.map(target => ({...target, guide:false})),
    update(dt, viewer) {
      performance.update(dt, true); lighting.update(dt, viewer);
      audience.update(dt, viewer); publicPeople.update(dt, viewer);
    },
    unload() {
      publicPeople.dispose();
      for (const actor of actors) {
        const placement = actor.character.root.parent;
        actor.dispose();
        placement.removeFromParent();
      }
    },
  });
}
