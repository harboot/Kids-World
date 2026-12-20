import { createSceneTemplate } from '../../core/scene-template.js';
import { createCityNightStreet } from './city-night-street.js';
import { createCityNightAudience } from './city-night-audience.js';
import { createCityNightPublic } from './city-night-public.js';
import { createCityNightLighting } from './city-night-lighting.js';
import { cityStageLayout, createCityNightStage } from './city-night-stage.js';
import { addPerformer, performers } from './performers.js';
import { createConcertPerformance } from './concert-performance.js';
import { createCityNightFinale } from './city-night-finale.js';
import { createCityNightPlay } from './city-night-play.js';
import { concertCues, showMusic, cityConcertTracks } from './concert-audio.js';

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

  const play = createCityNightPlay(context,stage,cue);
  const finale=createCityNightFinale(context,stage,{performance,audience,play,cue});
  let trackIndex=0;
  const tap=(id,object,action,sound)=>({id,object,guide:false,onTap(){action();cue(sound);return true;}});
  const cycleMusic=()=>{
    trackIndex=(trackIndex+1)%cityConcertTracks.length;
    const score=cityConcertTracks[trackIndex];
    room.music=score;context.setSceneMusic?.(score);
    performance.setBeat(score.beat);lighting.setBeat(score.beat);
    audience.setBeat(score.beat);play.setBeat(score.beat);
  };
  const equipment=[
    ...stage.children.filter(o=>o.name==='Outdoor PA speaker').map((o,i)=>tap('city-speaker-'+i,o,cycleMusic,'speaker')),
    ...lighting.spots.flatMap((s,i)=>[tap('city-spotlight-'+i,s.support,lighting.cyclePalette,'spotlight'),tap('city-light-head-'+i,s.head,lighting.cyclePalette,'spotlight')]),
    ...street.billboards.screens.map((s,i)=>tap('city-billboard-'+i,s.group,()=>street.billboards.cycle(s),'ledMode')),
    tap('city-audience',audience.group,audience.cheer,'encoreBoard'),
    ...street.storefronts.map((s,i)=>tap('city-shop-window-'+i,s.object,s.cycle,'ledMode')),
    ...play.targets,finale.target,
  ];
  const room=createSceneTemplate({
    ...descriptor, renderScene: scene, ground: () => 0,
    // Closer, near-audience height framing keeps the full cast readable while
    // retaining the deep city backdrop and space at the edges for future crowds.
    position: [0, 2.75, 8.8], target: [0, 1.75, -1.0],
    framing: { verticalFov: 41, minVerticalFov: 38, fitNarrow: true, photoMagnification: 1.16 },
  }).complete({
    tutorial: false, tapGuide: false,
    intro:{duration:5,cameraOffset:context.reducedMotion?.()?[0,0,0]:[-.65,.20,.55],cues:[
      {at:.65,run:()=>cue('encoreBoard')},
      {at:1.15,run:()=>audience.cheer()},
      {at:2.10,run:()=>play.targets.find(t=>t.id==='city-bubbles')?.onTap()},
    ]},
    music: showMusic,
    tapTargets: [...performance.tapTargets.map(target => ({...target, guide:false})),...equipment.map(t=>({...t,sceneId:descriptor.id,silent:true}))],
    update(dt, viewer) {
      finale.update(dt);performance.update(dt, true); lighting.update(dt, viewer);street.update(dt,!!context.reducedMotion?.());
      audience.update(dt, viewer); publicPeople.update(dt, viewer);play.update(dt);
    },
    unload() {
      finale.dispose();play.dispose();publicPeople.dispose();
      for (const actor of actors) {
        const placement = actor.character.root.parent;
        actor.dispose();
        placement.removeFromParent();
      }
    },
  });
  return room;
}
