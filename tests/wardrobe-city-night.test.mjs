import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import wardrobe from '../areas/wardrobe-concert/index.js';
import { metadata } from '../areas/wardrobe-concert/metadata.js';
import { cityStageLayout } from '../areas/wardrobe-concert/city-night-stage.js';
import { showMusic } from '../areas/wardrobe-concert/concert-audio.js';
import { sceneVerticalFov } from '../core/scene-framing.js';
import { cityStreetLayout } from '../areas/wardrobe-concert/city-night-street.js';

const build = (index = 4) => {
  const scene = new THREE.Scene();
  return wardrobe.load({camera:new THREE.PerspectiveCamera()}).sceneFactories[index].build({THREE,scene,reducedMotion:()=>false});
};

test('the fifth scene is registered without changing the original scene order', () => {
  const ids = ['aria-wardrobe','nova-wardrobe','luma-wardrobe','concert-stage','city-night-concert'];
  assert.equal(metadata.sceneCount, 5);
  assert.deepEqual(metadata.scenes.map(s=>s.id),ids);
  assert.deepEqual(wardrobe.load().sceneFactories.map(s=>s.id),ids);
  const room=build();
  assert.equal(room.config.id,'city-night-concert');
  assert.deepEqual(room.objectQueue,[]);
  assert.deepEqual(room.tapTargets.filter(t=>t.id.startsWith('concert-performer-')).map(t=>t.id),['concert-performer-aria','concert-performer-nova','concert-performer-luma']);
  assert.equal(room.music,showMusic);
  assert.equal(room.tapGuide,false);
  assert.equal(room.tutorial,false);
  assert.equal(room.scene.background.getHex(),0x141a39);
});

test('street has buildings on both sides and a clear central performance area', () => {
  const room=build(), street=room.scene.getObjectByName('City Night Street');
  const buildings=street.children.filter(g=>g.name.endsWith(' building'));
  assert.equal(buildings.length,10);
  assert.equal(buildings.filter(g=>g.position.x<0).length,5);
  const { minX,maxX,minZ,maxZ }=cityStreetLayout.performance;
  const reserved=new THREE.Box3(new THREE.Vector3(minX,.06,minZ),new THREE.Vector3(maxX,3,maxZ));
  room.scene.updateMatrixWorld(true);
  for(const g of street.children) {
    if(g.name==='Pedestrian avenue'||g.name==='Moon and stars') continue;
    assert.ok(!new THREE.Box3().setFromObject(g).intersectsBox(reserved),g.name);
  }
  assert.ok(street.getObjectByName('Street lamp'));
  assert.ok(street.getObjectByName('Sidewalk planter'));
});

test('scene has finite instanced bounds and visible streetscape at reference camera', () => {
  const room=build(), camera=new THREE.PerspectiveCamera(room.config.framing.verticalFov,16/9,.1,120);
  camera.position.set(...room.config.position);
  camera.lookAt(...room.config.target);
  camera.updateMatrixWorld(true);
  const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  room.scene.updateMatrixWorld(true);
  const street=room.scene.getObjectByName('City Night Street');
  let batchCount=0;
  street.traverse(mesh=>{
    if(!mesh.isInstancedMesh)return;
    batchCount++;
    assert.ok(mesh.count>0 && mesh.boundingSphere.radius>0 && Number.isFinite(mesh.boundingSphere.radius));
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  });
  assert.ok(batchCount>0);
  for(const side of [-1,1]){
    assert.ok(street.children.some(g=>g.name.endsWith(' building')&& Math.sign(g.position.x)===side &&
      frustum.intersectsBox(new THREE.Box3().setFromObject(g))));
  }
});

test('the existing indoor concert still builds its performers and draggable equipment',()=>{
  const room=build(3);
  assert.equal(room.config.id,'concert-stage');
  for(const name of ['Aria','Nova','Luma'])assert.ok(room.scene.getObjectByName(name));
  assert.ok(room.objectQueue.length>0);
  assert.ok(!room.scene.getObjectByName('City Night Street'));
  room.update(.016);
  room.unload();
});

test('outdoor stage is low, fully furnished, and all performers dance without player input',()=>{
  const room=build();
  const stage=room.scene.getObjectByName('City Concert Stage');
  const stageBounds=new THREE.Box3().setFromObject(stage);
  const { minX,maxX,minZ,maxZ }=cityStreetLayout.performance;
  assert.ok(stageBounds.min.x>=minX && stageBounds.max.x<=maxX);
  assert.ok(stageBounds.min.z>=minZ && stageBounds.max.z<=maxZ);
  const deck=stage.getObjectByName('Portable stage deck');
  assert.ok(Math.abs(new THREE.Box3().setFromObject(deck).max.y-cityStageLayout.y)<1e-6);
  const cast=['Aria','Nova','Luma'].map(name=>room.scene.getObjectByName(name));
  const start=cast.map(root=>{
    const rotations=[];
    root.traverse(n=>rotations.push(...n.quaternion.toArray()));
    return rotations;
  });
  for(let i=0;i<120;i++)room.update(1/60);
  cast.forEach((root,i)=>{
    assert.equal(root.position.x,cityStageLayout.slots[i].x);
    assert.equal(root.position.z,cityStageLayout.slots[i].z);
    const bounds=new THREE.Box3().setFromObject(root);
    assert.ok(bounds.min.y>=cityStageLayout.y-.02 && bounds.min.y<cityStageLayout.y+.10);
    const rotations=[];
    root.traverse(n=>rotations.push(...n.quaternion.toArray()));
    assert.notDeepEqual(rotations,start[i]);
    assert.ok(rotations.every(Number.isFinite));
  });
  // Preserve full body and stage in landscape without moving the camera.
  for(const aspect of [4/3,16/9,21/9]){
    const camera=new THREE.PerspectiveCamera(sceneVerticalFov(aspect,room.config.framing),aspect,.1,120);
    camera.position.set(...room.config.position);
    camera.lookAt(...room.config.target);
    camera.updateMatrixWorld(true);
    for(const root of cast){
      const b=new THREE.Box3().setFromObject(root);
      for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
        const p=new THREE.Vector3(x,y,z).project(camera);
        assert.ok(Math.abs(p.x)<.95&&Math.abs(p.y)<.95,root.name+' '+aspect+' '+p.toArray());
      }
    }
  }
  room.unload();
  for(const root of cast)assert.equal(root.parent,null);
});

test('outdoor and indoor concerts use the same camera-scoped wardrobe selections',()=>{
  const camera=new THREE.PerspectiveCamera();
  const factories=wardrobe.load({camera}).sceneFactories;
  const scene=new THREE.Scene();
  const dressing=factories[0].build({THREE,scene,camera,reducedMotion:()=>true});
  const item=dressing.tapTargets.find(t=>t.id==='aria-tiara');
  assert.ok(item);
  item.onTap();
  dressing.update(.1);
  const name='Gold tiara';
  assert.ok(scene.getObjectByName('Aria').getObjectByName(name));
  dressing.unload();
  for(const i of [3,4]){
    const s=new THREE.Scene();
    const room=factories[i].build({THREE,scene:s,camera,reducedMotion:()=>true});
    assert.ok(s.getObjectByName('Aria').getObjectByName(name));
    room.update(.1);
    room.unload();
  }
  const s=new THREE.Scene();
  const fresh=wardrobe.load({camera:new THREE.PerspectiveCamera()}).sceneFactories[4].build({THREE,scene:s,reducedMotion:()=>true});
  assert.ok(!s.getObjectByName('Aria').getObjectByName(name),'outfit must not leak between games');
  fresh.unload();
});

test('performer taps are optional and reduced motion remains stable',()=>{
  let cues=0;
  const scene=new THREE.Scene();
  const room=wardrobe.load().sceneFactories[4].build({THREE,scene,reducedMotion:()=>true,playCue:()=>cues++});
  for(const t of room.tapTargets.filter(t=>t.id.startsWith('concert-performer-')))assert.equal(t.onTap(),true);
  assert.equal(cues,3);
  for(let i=0;i<60;i++)room.update(1/60);
  for(const name of ['Aria','Nova','Luma']) {
    scene.getObjectByName(name).traverse(n=>{
      assert.ok(n.position.toArray().every(Number.isFinite));
      assert.ok(n.quaternion.toArray().every(Number.isFinite));
    });
  }
  room.unload();
});

test('city billboards and spotlights animate smoothly while keeping the central stage clear',()=>{
  const room=build(), scene=room.scene;
  const displays=[], lights=[], reflections=[];
  scene.traverse(node=>{
    if(node.name==='Animated LED display')displays.push(node);
    if(node.name==='Outdoor moving spotlight')lights.push(node);
    if(node.name==='Neon street reflection')reflections.push(node);
  });
  assert.ok(displays.length>=6);
  assert.equal(lights.length,2);
  assert.equal(reflections.length,8);
  const camera=new THREE.PerspectiveCamera(room.config.framing.verticalFov,16/9,.1,120);
  camera.position.set(...room.config.position);
  camera.lookAt(...room.config.target);
  camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
  const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const side of [-1,1]){
    assert.ok(displays.some(d=>Math.sign(d.getWorldPosition(new THREE.Vector3()).x)===side&&frustum.intersectsObject(d)), 'visible billboard on each street side');
  }
  const image=displays[0].material.map;
  assert.equal(image.image.width,64);assert.equal(image.image.height,48);
  const pixels=image.image.data, before=pixels.slice(), oldVersion=image.version;
  const original=lights.map(l=>l.target.position.clone());
  const nodes=new Set();scene.traverse(n=>nodes.add(n));
  let min=Infinity,max=-Infinity;
  for(let i=0;i<480;i++){
    room.update(1/60,camera.position);
    for(const light of lights){
      min=Math.min(min,light.intensity);max=Math.max(max,light.intensity);
      assert.equal(light.castShadow,false);
      assert.ok(Math.abs(light.target.position.x)<2.4);
      assert.ok(Math.abs(light.target.position.z)<=.51);
    }
  }
  assert.ok(min>=20&&max<=28,'restrained intensity variation');
  assert.equal(image.image.data,pixels,'reuse pixel buffer');
  assert.notDeepEqual(pixels,before);
  assert.ok(image.version>oldVersion);
  assert.ok(lights.some((light,i)=>!light.target.position.equals(original[i])));
  const after=new Set();scene.traverse(n=>after.add(n));
  assert.deepEqual(after,nodes,'lighting must not allocate scene objects every frame');
  room.unload();
});

test('reduced motion keeps outdoor displays and lighting stationary',()=>{
  let reduced=true;
  const scene=new THREE.Scene();
  const room=wardrobe.load().sceneFactories[4].build({THREE,scene,reducedMotion:()=>reduced});
  const display=scene.getObjectByName('Animated LED display');
  const light=scene.getObjectByName('Outdoor moving spotlight');
  const texture=display.material.map, version=texture.version;
  const before=texture.image.data.slice(), point=light.target.position.clone(), color=light.color.clone();
  for(let i=0;i<480;i++)room.update(1/60);
  assert.equal(texture.version,version);
  assert.deepEqual(texture.image.data,before);
  assert.ok(light.target.position.equals(point));
  assert.ok(light.color.equals(color));
  assert.equal(light.intensity,24);
  reduced=false;
  for(let i=0;i<300;i++)room.update(1/60);
  assert.ok(!light.target.position.equals(point));
  assert.ok(texture.version>version);
  reduced=true;room.update(1/60);
  const still=texture.version;
  for(let i=0;i<120;i++)room.update(1/60);
  assert.equal(texture.version,still);
  room.unload();
});

test('outdoor crowd wraps around the stage, animates and keeps cast sightlines clear', async()=>{
  const {cityAudienceLayout}=await import('../areas/wardrobe-concert/city-night-audience.js');
  const fans=cityAudienceLayout(), room=build();
  const crowd=room.scene.getObjectByName('City Concert Audience');
  assert.equal(fans.length,44);
  assert.ok(crowd.children.every(m=>m.isInstancedMesh&&m.count===fans.length));
  assert.ok(crowd.getObjectByName('City fans phone'));
  assert.ok(crowd.getObjectByName('City fans lightstick'));
  assert.equal(new Set(fans.map(f=>f.mode)).size,5);
  const {width,depth,z}=cityStageLayout;
  const camera=new THREE.Vector3(...room.config.position);
  for(const f of fans){
    assert.ok(Math.abs(f.x)<cityStreetLayout.roadHalfWidth-.35);
    assert.ok(Math.abs(f.x)>width/2+.25||Math.abs(f.z-z)>depth/2+.25);
    // A nearer fan must not enter a line from the camera to any performer.
    for(const slot of cityStageLayout.slots){
      if(f.z<=slot.z||f.z>=camera.z)continue;
      const ratio=(camera.z-f.z)/(camera.z-slot.z);
      const lineX=slot.x*ratio;
      assert.ok(Math.abs(f.x-lineX)>.7,JSON.stringify(f));
    }
  }
  const arms=crowd.getObjectByName('City fans rightArm');
  const before=arms.instanceMatrix.array.slice();
  for(let i=0;i<100;i++)room.update(1/60);
  assert.notDeepEqual(arms.instanceMatrix.array,before);
  assert.ok(arms.instanceMatrix.array.every(Number.isFinite));
  room.unload();
});

test('public NPCs walk, pause, turn toward the concert and resume in disjoint sidewalk sections',async()=>{
  const {createCityNightPublic,publicRoutes}=await import('../areas/wardrobe-concert/city-night-public.js');
  const scene=new THREE.Scene();
  const publicNpc=createCityNightPublic({THREE,scene,reducedMotion:()=>false});
  const {people}=publicNpc;
  assert.equal(people.length,6);
  const start=people.map(p=>p.root.position.clone());
  const states=people.map(()=>new Set());
  for(let i=0;i<600;i++){
    publicNpc.update(.05);
    people.forEach((p,j)=>{
      states[j].add(p.mode);
      assert.ok(Math.abs(p.root.position.x)>=5.9&&Math.abs(p.root.position.x)<=6.61);
      assert.ok(p.z>=publicRoutes[Math.floor(j/2)].min&&p.z<=publicRoutes[Math.floor(j/2)].max);
      assert.ok(Math.abs(p.root.position.y-.165)<1e-7);
      assert.ok(p.rig.joints.get('leftHip').rotation.toArray().slice(0,3).every(Number.isFinite));
    });
  }
  assert.ok(people.every((p,i)=>p.root.position.distanceTo(start[i])>.05));
  assert.ok(states.every(s=>s.has('walk')&&s.has('watch')));
  const watch=people.find(p=>p.mode==='watch');
  if(watch){
    publicNpc.update(.2);
    const expected=Math.atan2(-watch.root.position.x,-watch.root.position.z);
    assert.ok(Math.abs(Math.sin(watch.root.rotation.y-expected))<.4);
  }
  publicNpc.dispose();
  assert.equal(publicNpc.group.parent,null);
});

test('outdoor crowd and pedestrian positions remain stable with reduced motion',()=>{
  const scene=new THREE.Scene();
  const room=wardrobe.load().sceneFactories[4].build({THREE,scene,reducedMotion:()=>true});
  const group=scene.getObjectByName('City Public NPCs');
  const positions=group.children.map(n=>n.position.toArray());
  const arms=scene.getObjectByName('City fans leftArm');
  const before=arms.instanceMatrix.array.slice();
  for(let i=0;i<180;i++)room.update(1/60);
  assert.deepEqual(group.children.map(n=>n.position.toArray()),positions);
  assert.deepEqual(arms.instanceMatrix.array,before);
  room.unload();
  assert.equal(group.parent,null);
});

test('outdoor taps cycle three original tracks and preserve the automatic show',async()=>{
  const {cityConcertTracks}=await import('../areas/wardrobe-concert/concert-audio.js');
  const {validateTapTargets}=await import('../core/tap-interactions.js');
  const scores=[],scene=new THREE.Scene();
  const room=wardrobe.load().sceneFactories[4].build({THREE,scene,reducedMotion:()=>false,setSceneMusic:score=>scores.push(score)});
  validateTapTargets(room.tapTargets,[room.config]);
  assert.ok(room.tapTargets.every(t=>t.guide===false));
  assert.deepEqual(room.dragTargets,[]);
  const actor=scene.getObjectByName('Nova');
  const tap=id=>assert.equal(room.tapTargets.find(t=>t.id===id).onTap(),true);
  for(let i=1;i<=3;i++){
    tap('city-speaker-'+(i%2));
    assert.equal(room.music,cityConcertTracks[i%3]);
    assert.equal(scores.at(-1),room.music);
    const before=[];actor.traverse(n=>before.push(...n.quaternion.toArray()));
    for(let f=0;f<60;f++)room.update(1/60);
    const after=[];actor.traverse(n=>after.push(...n.quaternion.toArray()));
    assert.notDeepEqual(after,before);
  }
  room.unload();
});

test('manual lights, LED, windows and audience react even in reduced motion',()=>{
  const scene=new THREE.Scene();
  const room=wardrobe.load().sceneFactories[4].build({THREE,scene,reducedMotion:()=>true});
  const tap=id=>room.tapTargets.find(t=>t.id===id).onTap();
  const led=scene.getObjectByName('Animated LED display').material.map;
  const light=scene.getObjectByName('Outdoor moving spotlight');
  const window=room.tapTargets.find(t=>t.id==='city-shop-window-0').object.parent.getObjectByName('Illuminated details');
  const arms=scene.getObjectByName('City fans leftArm').instanceMatrix.array;
  const before=[led.image.data.slice(),light.color.clone(),window.instanceColor.array.slice(),arms.slice()];
  for(const id of ['city-billboard-0','city-spotlight-0','city-shop-window-0','city-audience'])tap(id);
  room.update(.1);
  assert.notDeepEqual(led.image.data,before[0]);
  assert.ok(!light.color.equals(before[1]));
  assert.notDeepEqual(window.instanceColor.array,before[2]);
  assert.notDeepEqual(arms,before[3]);
  for(let f=0;f<180;f++)room.update(1/60);
  assert.deepEqual(arms,before[3]);
  room.unload();
});

test('play prop bursts are bounded, repeatable and expire, including reduced motion',()=>{
  for(const reduced of [false,true]){
    const scene=new THREE.Scene();
    const room=wardrobe.load().sceneFactories[4].build({THREE,scene,reducedMotion:()=>reduced});
    const tap=id=>room.tapTargets.find(t=>t.id===id).onTap();
    const nodes=new Set();scene.traverse(n=>nodes.add(n));
    const effects=['city-bubbles','city-confetti','city-balloons'];
    for(const id of effects){tap(id);tap(id);}
    tap('city-robot');
    for(let f=0;f<60;f++)room.update(1/60);
    for(const id of effects){
      const particles=scene.getObjectByName(id+' effects').children;
      assert.ok(particles.some(p=>p.visible));
      assert.ok(particles.every(p=>p.position.toArray().every(Number.isFinite)));
    }
    const arm=scene.getObjectByName('Robot arm');
    assert.notEqual(arm.rotation.z,0);
    for(let f=0;f<300;f++)room.update(1/60);
    for(const id of effects)assert.ok(scene.getObjectByName(id+' effects').children.every(p=>!p.visible));
    assert.equal(Math.abs(arm.rotation.z),0);
    const after=new Set();scene.traverse(n=>after.add(n));assert.deepEqual(after,nodes);
    room.unload();
  }
});

test('the city opening uses the standard five-second fade and restores gameplay',async()=>{
  const {createSceneIntro,sceneIntroPose}=await import('../core/cinematic.js');
  const room=build();
  assert.equal(room.intro.duration,5);
  const opacities=[],poses=[];let ready=0;
  const intro=createSceneIntro({setOpacity:v=>opacities.push(v),setPose:p=>poses.push(p)});
  intro.mount(room,()=>ready++);
  assert.equal(intro.waiting,true);assert.equal(intro.start(),true);
  for(let i=0;i<51;i++){intro.update(.1);room.update(.1);}
  assert.equal(ready,1);assert.equal(intro.active,false);assert.equal(opacities.at(-1),0);
  assert.deepEqual(sceneIntroPose(room.config,room.intro,1).position,room.config.position);
  assert.notDeepEqual(poses[0].position,room.config.position);
  intro.mount(room,()=>ready++);assert.equal(intro.waiting,false);assert.equal(ready,2);
  room.unload();
});

test('the optional encore star triggers a finite ride, restores the view, and supports cancellation',async()=>{
  const {createSceneRide}=await import('../core/scene-ride.js');
  const {createTapPicker}=await import('../core/tap-interactions.js');
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(41,16/9,.1,120);
  const ride=createSceneRide(THREE,{camera});
  const room=wardrobe.load().sceneFactories[4].build({THREE,scene,reducedMotion:()=>false,
    startSceneRide:config=>ride.start(config),isSceneRide:()=>ride.active});
  camera.position.set(...room.config.position);camera.lookAt(...room.config.target);camera.updateMatrixWorld(true);
  const start=camera.position.clone(),rotation=camera.quaternion.clone();
  scene.updateMatrixWorld(true);
  const star=room.tapTargets.find(t=>t.id==='city-encore');
  const pos=star.object.getWorldPosition(new THREE.Vector3()).project(camera);
  const hit=createTapPicker(THREE,camera)(room.tapTargets,{left:0,top:0,width:960,height:540},(pos.x+1)*480,(1-pos.y)*270);
  assert.equal(hit?.target.id,star.id);
  assert.equal(star.onTap(),true);assert.ok(ride.active);
  for(let i=0;i<120;i++){room.update(1/60);ride.update(1/60);}
  assert.ok(!camera.position.equals(start));
  assert.ok(scene.getObjectByName('city-confetti effects').children.some(p=>p.visible));
  for(let i=0;i<240;i++){room.update(1/60);ride.update(1/60);}
  assert.equal(ride.active,false);assert.ok(camera.position.equals(start));assert.ok(camera.quaternion.equals(rotation));
  assert.equal(star.onTap(),true);ride.cancel();room.update(.05);
  assert.equal(star.onTap(),true);ride.cancel();room.update(.05);
  room.unload();
});

test('reduced motion leaves the camera still during opening and encore',()=>{
  let rides=0;
  const scene=new THREE.Scene();
  const room=wardrobe.load().sceneFactories[4].build({THREE,scene,reducedMotion:()=>true,startSceneRide:()=>{rides++;return true;}});
  assert.deepEqual(room.intro.cameraOffset,[0,0,0]);
  const star=room.tapTargets.find(t=>t.id==='city-encore');
  const cast=scene.getObjectByName('Nova'),sample=()=>{const q=[];cast.traverse(n=>q.push(...n.quaternion.toArray()));return q;};
  room.update(.1);const before=sample();assert.equal(star.onTap(),true);
  for(let i=0;i<60;i++)room.update(1/60);
  assert.notDeepEqual(sample(),before);assert.equal(rides,0);
  for(let i=0;i<300;i++)room.update(1/60);
  assert.deepEqual(sample(),before);
  room.unload();
});
