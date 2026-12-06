import { hasSceneIntroCompleted, markSceneIntroCompleted } from './scene-state.js';
// Area-owned cinematic player. Uses the normal world update and guideCamera
// contract; never moves the gameplay camera, schedules timers or owns actors.
const clamp01 = n => Math.max(0, Math.min(1, n));
export const cinematicEasing = Object.freeze({
  linear: t => t,
  smooth: t => t*t*(3-2*t),
});
const positive = (n, label) => {
  if (!Number.isFinite(n) || n <= 0) throw new RangeError(label+' must be positive.');
  return n;
};
const nonnegative = (n, label) => {
  if (!Number.isFinite(n) || n < 0) throw new RangeError(label+' must be nonnegative.');
  return n;
};
const easing = value => {
  if (value === undefined) return cinematicEasing.smooth;
  if (typeof value === 'function') return value;
  if (Object.hasOwn(cinematicEasing,value)) return cinematicEasing[value];
  throw new TypeError('Unknown cinematic easing: '+value);
};

export function createCinematicEngine({THREE, hud, signal}){
  const camera = new THREE.PerspectiveCamera(68,1,.05,1000);
  camera.name='CORE cinematic camera';
  const target = new THREE.Vector3();
  let active=null, disposed=false;

  function vector(value){
    const v=Array.isArray(value)?new THREE.Vector3(...value):new THREE.Vector3(value?.x,value?.y,value?.z);
    if(!value || ![v.x,v.y,v.z].every(Number.isFinite))throw new TypeError('Invalid cinematic camera point.');
    return v;
  }
  function compile({scenes,tracks=[],fadeIn=0,fadeOut=0,onFinish,onCancel,fov=68}){
    if(!Array.isArray(scenes)||!scenes.length)throw new TypeError('A cinematic needs at least one scene.');
    let duration=0;
    const shots=scenes.map((scene,j)=>{
      const length=positive(scene.duration,'Scene duration'),start=duration;
      const fade=nonnegative(scene.transitionFade??0,'Transition fade');
      duration+=length;
      const c=scene.camera;
      if(!c)throw new TypeError('Scene camera is required.');
      return {start,end:duration,length,fade:j?fade:0,
        from:vector(c.from),to:vector(c.to??c.from),
        focusFrom:vector(c.lookFrom),focusTo:vector(c.lookTo??c.lookFrom),
        ease:easing(c.easing),onEnter:scene.onEnter};
    });
    for(let j=1;j<shots.length;j++){
      if(shots[j].fade>Math.min(shots[j-1].length,shots[j].length)/2)
        throw new RangeError('Transition fade exceeds adjacent scene duration.');
    }
    nonnegative(fadeIn,'Fade in');nonnegative(fadeOut,'Fade out');
    if(fadeIn>shots[0].length||fadeOut>shots.at(-1).length)throw new RangeError('Fade exceeds scene duration.');
    const actions=tracks.map(track=>{
      const start=nonnegative(track.start??0,'Track start'),length=positive(track.duration,'Track duration');
      if(start+length>duration+1e-8||typeof track.update!=='function')throw new TypeError('Invalid cinematic track.');
      return {start,length,end:start+length,update:track.update,ease:easing(track.easing??'linear'),done:false};
    });
    if(!Number.isFinite(fov)||fov<=0||fov>=180)throw new RangeError('Invalid cinematic field of view.');
    return {shots,actions,duration,fadeIn,fadeOut,onFinish,onCancel,fov,time:0,shot:-1,release:null,overlay:null};
  }
  function overlayFor(run){
    if(!hud?.ownerDocument||!(run.fadeIn||run.fadeOut||run.shots.some(s=>s.fade)))return null;
    const overlay=hud.ownerDocument.createElement('div');
    overlay.className='core-cinematic-fade';
    overlay.setAttribute('aria-hidden','true');
    Object.assign(overlay.style,{position:'absolute',inset:'0',background:'#000',opacity:'0',pointerEvents:'none',zIndex:'9999'});
    hud.appendChild(overlay);
    return overlay;
  }
  function draw(run){
    // Enter every crossed scene exactly once, including when a frame
    // advances over several scene boundaries. Tracks reach their final pose.
    while(run.shot+1<run.shots.length&&run.time>=run.shots[run.shot+1].start){
      run.shot++;
      run.shots[run.shot].onEnter?.();
      if(active!==run)return;
    }
    for(const track of run.actions){
      if(track.done||run.time<track.start)continue;
      const raw=clamp01((run.time-track.start)/track.length);
      track.done=run.time>=track.end-1e-9;
      track.update(track.done?1:track.ease(raw),run.time,raw);
      if(active!==run)return;
    }
    const shot=run.shots[run.shot],k=shot.ease(clamp01((run.time-shot.start)/shot.length));
    camera.position.lerpVectors(shot.from,shot.to,k);
    target.lerpVectors(shot.focusFrom,shot.focusTo,k);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    if(run.overlay){
      let alpha=0;
      if(run.fadeIn)alpha=Math.max(alpha,1-run.time/run.fadeIn);
      if(run.fadeOut)alpha=Math.max(alpha,1-(run.duration-run.time)/run.fadeOut);
      for(let j=1;j<run.shots.length;j++){
        const next=run.shots[j];
        if(next.fade)alpha=Math.max(alpha,1-Math.abs(run.time-next.start)/next.fade);
      }
      run.overlay.style.opacity=String(clamp01(alpha));
    }
  }
  function end(run,completed){
    if(active!==run)return;
    active=null;
    // Detach first so a callback cannot leave an orphan fade or stale lock.
    try { run.overlay?.remove(); }
    finally {
      try { run.release?.(); }
      finally {
        if(completed)run.onFinish?.();
        else run.onCancel?.();
      }
    }
  }
  function cancel(){if(active)end(active,false);}
  function dispose(){
    if(disposed)return;
    disposed=true;
    signal?.removeEventListener('abort',dispose);
    cancel();
  }
  if(signal?.aborted)disposed=true;
  else signal?.addEventListener('abort',dispose,{once:true});
  return {
    get active(){return active!==null;},
    play(config,{guideCamera}={}){
      if(disposed||active||typeof guideCamera!=='function')return false;
      const run=compile(config);
      camera.fov=run.fov;camera.updateProjectionMatrix();
      const release=guideCamera(()=>{},{camera,fov:run.fov});
      if(typeof release!=='function')return false;
      run.release=release;
      active=run;
      try {run.overlay=overlayFor(run);draw(run);}
      catch(error){end(run,false);throw error;}
      return active===run;
    },
    update(dt){
      const run=active;
      if(!run||!Number.isFinite(dt)||dt<=0)return;
      run.time=Math.min(run.duration,run.time+dt);
      if(run.duration-run.time<1e-9)run.time=run.duration;
      try {
        draw(run);
        if(active===run&&run.time>=run.duration)end(run,true);
      }catch(error){end(run,false);throw error;}
    },
    cancel,dispose,
  };
}

// Short fade-through-black transition for gameplay viewpoint changes.
// No timers or second camera: the owner advances it from the normal frame loop.
export function createFadeTransition({ setOpacity, fadeOut = .25, fadeIn = .35 }) {
  positive(fadeOut, 'Fade out');
  positive(fadeIn, 'Fade in');
  let run = null;
  function cancel() {
    run = null;
    setOpacity(0);
  }
  return {
    get active() { return run !== null; },
    start(switchView) {
      if (run || typeof switchView !== 'function') return false;
      run = { switchView, elapsed: 0, covered: false };
      setOpacity(0);
      return true;
    },
    update(dt) {
      if (!run || !Number.isFinite(dt) || dt <= 0) return;
      const current = run;
      current.elapsed += dt;
      if (!current.covered) {
        const t = clamp01(current.elapsed / fadeOut);
        setOpacity(cinematicEasing.smooth(t));
        if (t === 1) {
          current.covered = true;
          current.elapsed = 0;
          try { current.switchView(); }
          catch (error) { cancel(); throw error; }
        }
        // Render the changed viewpoint fully covered for at least one frame.
        return;
      }
      const t = clamp01(current.elapsed / fadeIn);
      if (t === 1) cancel();
      else setOpacity(1 - cinematicEasing.smooth(t));
    },
    cancel,
  };
}


// Standard opening: fade in, preview the complete playset, fade to gameplay.
export const STANDARD_SCENE_INTRO=Object.freeze({
  duration:5,fadeIn:.5,fadeOut:.5,gameplayFade:.5,
  cameraOffset:Object.freeze([-.75,.12,0]),
});

export function normalizeSceneIntro(definition){
  if(definition==null||definition===false)return null;
  if(typeof definition!=='object'||Array.isArray(definition))throw new TypeError('Expected scene intro configuration');
  const config={...STANDARD_SCENE_INTRO,...definition};
  const {duration,fadeIn,fadeOut,gameplayFade,cameraOffset}=config;
  if(![duration,fadeIn,fadeOut,gameplayFade].every(n=>Number.isFinite(n)&&n>0)||
    fadeIn+fadeOut+gameplayFade>=duration)throw new RangeError('Invalid scene intro timing');
  if(!Array.isArray(cameraOffset)||cameraOffset.length!==3||!cameraOffset.every(Number.isFinite))
    throw new TypeError('Invalid scene intro camera offset');
  const revealAt=duration-gameplayFade;
  const cues=config.cues??[];
  if(!Array.isArray(cues)||cues.some(cue=>!cue||!Number.isFinite(cue.at)||cue.at<0||cue.at>=revealAt||typeof cue.run!=='function'))
    throw new TypeError('Invalid scene intro cue');
  return {...config,cameraOffset:[...cameraOffset],cues:[...cues].sort((a,b)=>a.at-b.at),revealAt};
}

export function sceneIntroPose(scene,config,t){
  return {position:scene.position.map((v,i)=>v+config.cameraOffset[i]*(1-cinematicEasing.smooth(clamp01(t)))),target:[...scene.target]};
}

// Only completed first visits are remembered; revisiting keeps the scene state.
export function createSceneIntro({setOpacity,setActive=()=>{},setWaiting=()=>{},setPose=()=>{}}){
  let run=null;
  function cancel(){
    if(run?.started&&!run.ready)run.scene.reset?.();
    run=null;setOpacity(0);setActive(false);setWaiting(false);
  }
  function mount(scene,onReady){
    cancel();
    const config=normalizeSceneIntro(scene?.intro);
    if(!config||hasSceneIntroCompleted(scene)){onReady();return;}
    run={scene,config,onReady,time:0,cue:0,ready:false,started:false};
    setWaiting(true);
  }
  function start(){
    if(!run||run.started)return false;
    run.started=true;setWaiting(false);setActive(true);setOpacity(1);
    return true;
  }
  function update(dt){
    if(!run?.started||!Number.isFinite(dt)||dt<0)return;
    const r=run,c=r.config;
    r.time=Math.min(c.duration,r.time+dt);
    if(!r.ready){
      if(r.scene.config)setPose(sceneIntroPose(r.scene.config,c,r.time/c.revealAt));
      while(r.cue<c.cues.length&&c.cues[r.cue].at<=r.time)c.cues[r.cue++].run();
      if(r.time>=c.revealAt){
        setOpacity(1);
        r.scene.reset?.();
        r.ready=true;markSceneIntroCompleted(r.scene);r.onReady();
        // Keep the arena change covered for one rendered frame.
        return;
      }
    }
    const alpha=r.time<c.fadeIn?1-r.time/c.fadeIn:r.time<c.revealAt-c.fadeOut?0:r.time<c.revealAt?(r.time-c.revealAt+c.fadeOut)/c.fadeOut:1-(r.time-c.revealAt)/c.gameplayFade;
    setOpacity(clamp01(alpha));
    if(r.time>=c.duration){run=null;setOpacity(0);setActive(false);setWaiting(false);}
  }
  return {mount,start,update,cancel,get waiting(){return Boolean(run&&!run.started);},get active(){return Boolean(run?.started);}};
}
