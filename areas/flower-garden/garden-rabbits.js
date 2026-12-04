import { addGroup, SURFACE_GAP } from '../../core/geometry.js';
import { EYE_HEIGHT } from '../../core/player.js';

const legacyPatch = { x: 11.6, z: 3.5 };
const legacyTray = { x: 15.24, z: 4.04 };
const legacyHomes = [
  [14.24, 10.3, 0xe6daca, -.6], [15.2, 12.9, 0xa38472, .8], [16.8, 14.18, 0xd1baa5, -.95],
  [18.73, 13.93, 0xeae0d2, 2.05], [18.28, 10.9, 0x9a9392, 2.8],
];
const smooth = t => t * t * (3 - 2 * t);

export function addRabbits(THREE, { scene, mesh, box, facet, matte, obstacles, collision, getTerrainHeight,
  playerRadius, signal, reducedMotion, feedRabbits, batchParts, playCue, layout }) {
  const patch = layout?.patch ?? legacyPatch, tray = layout?.tray ?? legacyTray, homes = layout?.homes ?? legacyHomes;
  const soil = matte(0x8f6847);
  const furWhite = matte(0xf5e8d6);
  const stalk = matte(0x619b42);
  const jade = matte(0x507839);
  const carrotOrange = matte(0xe78331);
  const pink = matte(0xdba8a5);
  const eyes = matte(0x302727);
  const rootShape = new THREE.ConeGeometry(1, 1, 7);
  const rounded = new THREE.SphereGeometry(1, 9, 7);
  const rim = matte(0xb08558);
  const grove = addGroup(THREE, scene, 'Carrot patch', patch.x, getTerrainHeight(patch.x, patch.z), patch.z);
  const feeder = addGroup(THREE, scene, 'Rabbit feeding tray', tray.x, getTerrainHeight(tray.x, tray.z), tray.z);
  const part = (parent, shape, color, x, y, z, w, h, d) => mesh(shape, color, x, y, z, w, h, d, parent);

  function carrot(parent, x, y, z, lying = false) {
    const bunch = addGroup(THREE, parent, 'Carrot', x, y, z);
    part(bunch, rootShape, carrotOrange, 0, 0, 0, .092, .34, .092).rotation.z = Math.PI;
    for (const side of [-1, 0, 1]) {
      const leaf = part(bunch, facet, side === 0 ? jade : stalk, side * .067, .232, 0, .045, .15, .044);
      leaf.rotation.z = -side * .49;
    }
    if (lying) bunch.rotation.set(Math.PI / 2, 0, x * 1.3);
    batchParts(bunch);
    return bunch;
  }

  const crops = [];
  for (const row of [-1, 0, 1]) {
    const z = row * .46;
    part(grove, box, soil, 0, .043 + SURFACE_GAP.detail, z, 2.22, .1, .32);
    for (let col = -2; col <= 2; col++) crops.push(carrot(grove, col * .418, .101, z));
  }
  const sign = addGroup(THREE, grove, 'Carrot patch marker', -1.23, 0, -.5);
  part(sign, box, rim, 0, .48, 0, .1, .96, .105);
  part(sign, box, soil, 0, .865, 0, .6, .37, .115);
  carrot(sign, 0, .842, .088).scale.setScalar(.65);

  part(feeder, box, rim, 0, .127, 0, 1.32, .13, .72);
  part(feeder, box, soil, 0, .199, 0, 1.22, .022, .63);
  for (const side of [-1, 1]) {
    part(feeder, box, rim, side * .627, .227, 0, .067, .119, .72);
    part(feeder, box, rim, 0, .227, side * .329, 1.187, .119, .061);
  }
  obstacles.push(collision(tray.x, tray.z, 1.32, .72, feeder.position.y + .29));
  const food = homes.map((_, i) => carrot(feeder, (i - 2) * .219, .281, 0, true));

  // Large, reachable carrots in the foreground of the fixed Rabbit Hill shot.
  const supply = addGroup(THREE, scene, 'Rabbit Hill carrot supply');
  const pilotCarrots = [-.78, 0, .78].map((dx, i) => {
    const x = (layout?.supplyX ?? 16.5) + dx, z = layout?.supplyZ ?? 8.8;
    const item = carrot(supply, x, getTerrainHeight(x, z) + (layout?.planted ? -.11 : .23), z, !layout?.planted);
    item.rotation.set(layout?.planted?0:Math.PI / 2, 0, layout?.planted?0:(i - 1) * .32);
    item.scale.setScalar(2.05);
    return item;
  });
  const regrow=pilotCarrots.map(()=>0);
  const droppedCarrot = carrot(scene, 0, 0, 0, true);
  droppedCarrot.name = 'Rabbit Hill dropped carrot';
  droppedCarrot.scale.setScalar(1.8);
  droppedCarrot.visible = false;
  layout?.placement?.register(droppedCarrot,.35);

  // Non-rendered terrain-following drop surface: raycast only on release.
  // Sampling the actual terrain avoids placing food inside the hill.
  let dropSurface = layout?.dropSurface;
  if (!dropSurface) {
  const positions = [], indices = [], columns = 22, rows = 20;
  for (let row = 0; row <= rows; row++) for (let col = 0; col <= columns; col++) {
    const x = (layout?.dropX ?? 13.4) + col * (layout?.dropWidth ?? 6.16) / columns;
    const z = (layout?.dropZ ?? 9.25) + row * (layout?.dropDepth ?? 5.6) / rows;
    positions.push(x, getTerrainHeight(x, z) + .035, z);
    if (row < rows && col < columns) {
      const i = row * (columns + 1) + col, j = i + columns + 1;
      indices.push(i, j, i + 1, i + 1, j, j + 1);
    }
  }
  const dropGeometry = new THREE.BufferGeometry();
  dropGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  dropGeometry.setIndex(indices);
  dropSurface = new THREE.Mesh(dropGeometry, new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
  dropSurface.name = 'Rabbit Hill ground drop surface';
  scene.add(dropSurface);
  }

  batchParts(grove);
  batchParts(sign);
  batchParts(feeder);
  if (layout) { grove.visible = false; feeder.visible = false; }

  const rabbits = homes.map(([x, z, color, yaw], index) => {
    const fur = matte(color);
    const root = addGroup(THREE, scene, `Hill rabbit ${index + 1}`, x, 0, z);
    root.scale.setScalar(layout?.rabbitScale ?? 1);
    const body = addGroup(THREE, root, 'Rabbit body');
    part(body, rounded, fur, 0, .3, -.115, .288, .292, .394);
    part(body, facet, furWhite, 0, .43, -.492, .121, .128, .13);
    const head = addGroup(THREE, body, 'Rabbit head', 0, .472, .194);
    part(head, rounded, fur, 0, .105, .02, .216, .229, .206);
    part(head, rounded, furWhite, 0, .035, .17, .148, .108, .098);
    part(head, facet, pink, 0, .09, .249, .057, .043, .039);
    const ears = [];
    for (const side of [-1, 1]) {
      part(body, rounded, fur, side * .224, .133, -.14, .132, .127, .226);
      part(body, rounded, furWhite, side * .109, .08, .221, .086, .073, .137);
      part(head, rounded, eyes, side * .162, .16, .151, .05, .052, .038);
      part(head, rounded, furWhite, side * .163, .178, .181, .016, .015, .011);
      const ear = addGroup(THREE, head, 'Rabbit ear', side * .12, .246, -.004);
      part(ear, rounded, fur, 0, .18, 0, .082, .247, .074);
      part(ear, rounded, pink, 0, .2, .053, .051, .181, .027);
      batchParts(ear);
      ears.push(ear);
    }
    batchParts(head);
    batchParts(body);
    const tx = tray.x + (index - 2) * .67;
    const tz = tray.z + .92 - Math.abs(index - 2) * .075;
    return { x, z, yaw, tx, tz, root, body, head, ears, progress: 0, reaction: 0, participating: false, dragging: false, pilotStartX: x, pilotStartZ: z, pilotTargetX: tx, pilotTargetZ: tz };
  });

  const available = () => !signal?.aborted;
  for(const r of rabbits)layout?.placement?.register(r.root,.52,()=>r.participating?[r.root.position,new THREE.Vector3(r.x,0,r.z),new THREE.Vector3(r.pilotTargetX,0,r.pilotTargetZ)]:[r.root.position]);
  function constrain(point) { if (layout?.constrainPosition) layout.constrainPosition(point); return point; }
  let phase = 'idle';
  let held = false;
  let elapsed = 0;
  let feedingTime = 0;
  let pilotFeeding = false;
  let selectedCarrot = null;
  let movingGroundCarrot = false;

  function pose(rabbit, i, still) {
    if (rabbit.dragging) return;
    const { progress, yaw, root, head, ears } = rabbit;
    const localFeed = pilotFeeding && rabbit.participating;
    const x = localFeed ? rabbit.pilotStartX : rabbit.x, z = localFeed ? rabbit.pilotStartZ : rabbit.z;
    const tx = localFeed ? rabbit.pilotTargetX : rabbit.tx, tz = localFeed ? rabbit.pilotTargetZ : rabbit.tz;
    const t = smooth(progress);
    const hopping = progress > 0 && progress < 1;
    let px = x + (tx - x) * t;
    let pz = z + (tz - z) * t;
    if(localFeed && rabbit.feedAngle!==undefined){
      const cx=droppedCarrot.position.x,cz=droppedCarrot.position.z;
      const a0=Math.atan2(x-cx,z-cz),r0=Math.hypot(x-cx,z-cz);
      const a=a0+rabbit.feedAngle*t,dist=r0+(rabbit.feedDistance-r0)*t;
      px=cx+Math.sin(a)*dist;pz=cz+Math.cos(a)*dist;
    }
    const travel=localFeed?Math.hypot(tx-x,tz-z):Infinity;
    // Hop only when covering ground. Nearby rabbits eat in place.
    const moving=hopping && travel>.22;
    const hops=localFeed?Math.max(1,Math.round(travel/ .45)):8;
    let hop=moving&&!still?Math.abs(Math.sin(progress*Math.PI*hops)) * Math.min(.2,travel*.24):0;
    const reacting = (phase === 'idle' || phase === 'waiting' || (pilotFeeding && !rabbit.participating)) && rabbit.reaction > 0 && !still;
    const reactionKind = layout ? i % 3 : 0;
    const running = reacting && reactionKind === 0;
    const reactionProgress = 1-rabbit.reaction/1.6;
    const envelope = reacting ? Math.sin(Math.PI*reactionProgress) : 0;
    if (running) {
      const a = (1 - rabbit.reaction / 1.6) * 2 * Math.PI;
      px += .38 * Math.sin(a);
      pz += .38 * (1 - Math.cos(a));
      hop = Math.abs(Math.sin(a * 2)) * .27;
    }
    root.position.set(px, getTerrainHeight(px, pz) + hop, pz);
    const goingHome = phase === 'return';
    root.rotation.y = running ? Math.PI / 2 - (1 - rabbit.reaction / 1.6) * 2 * Math.PI : progress === 0 ? yaw : Math.atan2(tx - x, tz - z) + (goingHome ? Math.PI : 0);
    const eating=localFeed&&(phase==='eat'||(phase==='approach'&&progress>=1));
    if (eating) root.rotation.y = Math.atan2(droppedCarrot.position.x - px, droppedCarrot.position.z - pz);
    head.rotation.x = (eating||(!pilotFeeding&&phase==='eat')) ? .33 + (still ? 0 : Math.sin(elapsed * 14 + i) * .11) : 0;
    // Individual repeatable reactions: circle hop, rear up, or groom.
    rabbit.body.rotation.x = reacting && reactionKind===1 ? -.48*envelope : 0;
    rabbit.body.position.y = reacting && reactionKind===1 ? .12*envelope : 0;
    if(reacting && reactionKind===2){head.rotation.x=.48*envelope+.12*Math.sin(reactionProgress*8*Math.PI)*envelope;head.rotation.z=.16*Math.sin(reactionProgress*6*Math.PI)*envelope;}else head.rotation.z=0;
    ears.forEach((ear, e) => {
      const side = 2 * e - 1;
      ear.rotation.z = -side * .16 + (still ? 0 : Math.sin(elapsed * 2.6 + i + side) * .055) + (reacting && reactionKind===2 ? side*.22*envelope*Math.sin(reactionProgress*8*Math.PI) : 0);
    });
  }

  function pickCarrots() {
    if (!available() || held || phase !== 'idle') return;
    held = true;
    crops[2].visible = false;
    crops[7].visible = false;
    crops[12].visible = false;
  }

  function beginFeeding() {
    if (!available() || !held || phase !== 'idle') return;
    held = false;
    phase = 'approach';
    food.forEach(item => { item.visible = true; });
  }

  function dropCarrot(target, hit) {
    if (!available() || phase !== 'idle' || !pilotCarrots.includes(target.object) || !target.object.visible ||
        !hit?.point || !Number.isFinite(hit.point.x) || !Number.isFinite(hit.point.z)) return false;
    const point=layout?.placement ? layout.placement.resolve(droppedCarrot,hit.point,{radius:.35}) : constrain(hit.point.clone());
    if(!point)return false;
    const {x,z}=point;
    selectedCarrot = target.object;
    if(layout?.planted)regrow[pilotCarrots.indexOf(selectedCarrot)]=layout.regrowSeconds??8;
    selectedCarrot.visible = false;
    droppedCarrot.position.set(x, getTerrainHeight(x, z) + .12, z);
    droppedCarrot.rotation.set(Math.PI / 2, 0, .35);
    droppedCarrot.visible = true;
    droppedCarrot.scale.setScalar(1.8);
    pilotFeeding = true;
    phase = 'waiting';
    inviteNearby();
    return true;
  }

  function inviteNearby() {
    if (phase !== 'waiting' || movingGroundCarrot) return;
    const {x,z}=droppedCarrot.position;
    const nearby=rabbits.filter(r=>!r.dragging && Math.hypot(r.root.position.x-x,r.root.position.z-z)<=(layout?.attractionRadius ?? Infinity));
    if (!nearby.length) return;
    rabbits.forEach(r=>{r.participating=false;});
    nearby.sort((a,b)=>Math.hypot(a.root.position.x-x,a.root.position.z-z)-Math.hypot(b.root.position.x-x,b.root.position.z-z));
    for(const r of nearby){
      const sx=r.root.position.x,sz=r.root.position.z,base=Math.atan2(sx-x,sz-z);
      const radius=layout?.feedingRadius??.85;
      const distance=Math.hypot(sx-x,sz-z);
      // Already within eating reach: turn toward food, don't reposition.
      let chosen=layout&&distance<=radius+.12
        ? {to:new THREE.Vector3(sx,getTerrainHeight(sx,sz),sz),turn:0,d:distance,immediate:true}:null;
      for(const d of chosen?[]:[radius,radius+.25,radius+.5]){
        for(const turn of [0,.32,-.32,.64,-.64,.96,-.96,1.28,-1.28]){
          const p=new THREE.Vector3(x+Math.sin(base+turn)*d,0,z+Math.cos(base+turn)*d),to=constrain(p.clone());
          if(Math.hypot(p.x-to.x,p.z-to.z)>.07)continue;
          if(layout?.placement&&!layout.placement.free(r.root,to,.52))continue;
          chosen={to,turn,d};break;
        }
        if(chosen)break;
      }
      if(!chosen)continue;
      r.participating=true;r.pilotStartX=sx;r.pilotStartZ=sz;
      r.pilotTargetX=chosen.to.x;r.pilotTargetZ=chosen.to.z;r.feedAngle=chosen.turn;r.feedDistance=chosen.d;
      r.reaction=0;r.progress=chosen.immediate?1:0;
      r.feedDuration=Math.max(.18,Math.hypot(chosen.to.x-sx,chosen.to.z-sz)/1.15);
    }
    if(rabbits.some(r=>r.participating))phase='approach';
  }

  const rabbitDrags=layout ? rabbits.map((r,i)=>({
    id:'move-rabbit-'+i,sceneId:'rabbit-hill',object:r.root,dragSurface:dropSurface,constrainPosition:constrain,
    enabled:()=>available()&&(phase==='idle'||phase==='waiting'||(pilotFeeding&&!r.participating)),
    onDragState(active){r.dragging=active;if(active)r.reaction=0;},
  })) : [];
  const groundCarrot={id:'move-ground-carrot',sceneId:'rabbit-hill',object:droppedCarrot,
    enabled:()=>available()&&phase==='waiting'&&droppedCarrot.visible,
    onDragState(active){movingGroundCarrot=active;}};

  const nearGround = position => Math.abs(position.y - getTerrainHeight(position.x, position.z) - EYE_HEIGHT) < .65;
  return {
    tapTargets: rabbits.map((rabbit, index) => ({
      id: 'rabbit-' + index, sceneId: 'rabbit-hill', object: rabbit.root,
      onTap() {
        if (!available() || rabbit.dragging || (phase !== 'idle' && phase !== 'waiting' && (!pilotFeeding || rabbit.participating)) || rabbit.reaction > 0) return false;
        rabbit.reaction = 1.6;
        playCue?.([[79, { duration: .08, level: .10, wave: 'triangle' }], [84, { duration: .10, level: .09, wave: 'triangle' }, .08]]);
      },
    })),
    dragTargets: [...pilotCarrots.map((item, index) => ({
      id: 'rabbit-carrot-' + index, sceneId: 'rabbit-hill', object: item,
      enabled: () => available() && phase === 'idle' && item.visible && regrow[index]<=0,
      onDragState(active){if(layout?.planted)item.rotation.x=active?Math.PI/2:0;},
    })), ...rabbitDrags, ...(layout ? [groundCarrot] : [])],
    dropZones: [{ id: 'rabbit-hill-ground', sceneId: 'rabbit-hill', object: dropSurface,
      accepts: target => phase === 'idle' && pilotCarrots.includes(target.object), onDrop: dropCarrot },
      ...(layout ? [{id:'rabbit-reposition-ground',sceneId:'rabbit-hill',object:dropSurface,
        accepts:t=>rabbitDrags.includes(t)&&t.enabled(),
        onDrop(t,hit){
          const r=rabbits[rabbitDrags.indexOf(t)];
          const p=layout.placement ? layout.placement.resolve(r.root,hit.point) : constrain(hit.point.clone());
          if(!p)return false;
          const {x,z}=p;
          r.x=x;r.z=z;r.reaction=0;r.progress=0;
          pose(r,0,true);inviteNearby();return true;
        }},
        {id:'carrot-reposition-ground',sceneId:'rabbit-hill',object:dropSurface,
          accepts:t=>t===groundCarrot&&phase==='waiting',
          onDrop(t,hit){const p=layout.placement ? layout.placement.resolve(droppedCarrot,hit.point) : constrain(hit.point.clone());if(!p)return false;const {x,z}=p;droppedCarrot.position.set(x,getTerrainHeight(x,z)+.12,z);inviteNearby();return true;}}] : [])],
    interactions: [
      { ...patch, label: 'Pick carrots', anchorY: .61, radius: 1.9, reachable: nearGround,
        get active() { return available() && !held && phase === 'idle'; }, act: pickCarrots },
      { ...tray, label: 'Feed the rabbits', anchorY: .48, radius: 2.1,
        reachable: position => position.z < tray.z + .22 && nearGround(position),
        get active() { return available() && held && phase === 'idle'; }, act: beginFeeding },
    ],
    get hasCarrots() { return held; },
    get feeding() { return phase === 'approach' || phase === 'eat'; },
    blocks(x, z, feet) {
      return rabbits.some(({ root }) => feet < root.position.y + .85 &&
        Math.hypot(x - root.position.x, z - root.position.z) < playerRadius + .31);
    },
    update(dt, player) {
      if (!available()) return;
      elapsed += dt;
      if(layout?.planted)pilotCarrots.forEach((item,i)=>{
        if(regrow[i]<=0)return;
        regrow[i]=Math.max(0,regrow[i]-dt);
        const growth=THREE.MathUtils.clamp(1-regrow[i]/((layout.regrowSeconds??8)*.45),0,1);
        item.visible=growth>0;item.scale.setScalar(2.05*Math.max(.12,growth));
      });
      const still = reducedMotion?.();
      if (phase === 'waiting') inviteNearby();
      if (phase === 'approach' || phase === 'return') {
        const toward = phase === 'approach';
        let arrived = true;
        rabbits.forEach((rabbit, i) => {
          if (pilotFeeding && !rabbit.participating) return;
          const { progress } = rabbit;
          const x = pilotFeeding ? rabbit.pilotStartX : rabbit.x, z = pilotFeeding ? rabbit.pilotStartZ : rabbit.z;
          const tx = pilotFeeding ? rabbit.pilotTargetX : rabbit.tx, tz = pilotFeeding ? rabbit.pilotTargetZ : rabbit.tz;
          const noTravel=pilotFeeding&&Math.hypot(tx-x,tz-z)<=.22;
          const duration=pilotFeeding?(rabbit.feedDuration??1):(2.28+i*.24);
          const next = still||noTravel ? Number(toward) : THREE.MathUtils.clamp(progress + (toward ? 1 : -1) * dt / duration, 0, 1);
          const t = smooth(next);
          const px = x + (tx - x) * t;
          const pz = z + (tz - z) * t;
          if (still || !player || Math.hypot(player.x - px, player.z - pz) > playerRadius + .42 ||
              player.y > getTerrainHeight(px, pz) + EYE_HEIGHT + .9) rabbit.progress = next;
          if (rabbit.progress !== Number(toward)) arrived = false;
        });
        if (arrived) {
          phase = toward ? 'eat' : 'idle';
          if (toward) {
            feedingTime = 0;
            if (pilotFeeding) playCue?.([[67, { duration: .12, level: .12 }], [72, { duration: .16, level: .12 }, .12]]);
            else feedRabbits();
          } else {
            crops.forEach(item => { item.visible = true; });
            if (pilotFeeding) {
              droppedCarrot.visible = false;
              if (selectedCarrot && !layout?.planted) selectedCarrot.visible = true;
              selectedCarrot = null;
              pilotFeeding = false;
              rabbits.forEach(r=>{r.participating=false;r.feedAngle=undefined;});
            }
          }
        }
      } else if (phase === 'eat') {
        feedingTime += dt;
        if (pilotFeeding) {
          droppedCarrot.scale.setScalar(Math.max(.05, 1.8 * (1 - feedingTime / 2.15)));
          droppedCarrot.visible = feedingTime < 2.15;
        } else food.forEach((item, i) => { item.visible = feedingTime < .68 + i * .29; });
        if (feedingTime >= 2.55) {
          if (pilotFeeding) rabbits.filter(r=>r.participating).forEach(rabbit => { rabbit.pilotStartX = rabbit.x; rabbit.pilotStartZ = rabbit.z;
            const a0=Math.atan2(rabbit.x-droppedCarrot.position.x,rabbit.z-droppedCarrot.position.z);
            const a1=Math.atan2(rabbit.pilotTargetX-droppedCarrot.position.x,rabbit.pilotTargetZ-droppedCarrot.position.z);
            rabbit.feedAngle=Math.atan2(Math.sin(a1-a0),Math.cos(a1-a0)); });
          phase = 'return';
        }
      }
      rabbits.forEach((rabbit, index) => {
        rabbit.reaction = Math.max(0, rabbit.reaction - dt);
        pose(rabbit, index, still);
      });
    },
    reset() {
      phase = 'idle';
      held = false;
      elapsed = 0;
      feedingTime = 0;
      pilotFeeding = false;
      selectedCarrot = null;
      movingGroundCarrot = false;
      droppedCarrot.visible = false;
      pilotCarrots.forEach((item,i) => { item.visible = true;item.scale.setScalar(2.05);regrow[i]=0; });
      food.forEach(item => { item.visible = false; });
      crops.forEach(item => { item.visible = true; });
      rabbits.forEach((rabbit, index) => {
        rabbit.x=homes[index][0];rabbit.z=homes[index][1];
        rabbit.progress = 0;
        rabbit.reaction = 0;
        rabbit.participating=false;rabbit.dragging=false;rabbit.feedAngle=undefined;
        pose(rabbit, index, true);
      });
    },
  };
}
