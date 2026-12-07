import { sceneVerticalFov } from './scene-framing.js';

/** Camera projection and bounded observation crop, independent of WebGL rendering. */
export function createSceneCamera(camera,{size,onZoomChange=()=>{},invalidate=()=>{},zoomFactor=.58}){
  if(!Number.isFinite(zoomFactor)||zoomFactor<=0||zoomFactor>=1)throw new RangeError('Invalid zoom factor');
  let focus=null,frame=null,factor=1;
  const crop=()=>frame?.photoMagnification?1/frame.photoMagnification:zoomFactor;
  const clamp=value=>Math.max(factor/2,Math.min(1-factor/2,value));
  function applyZoom(width,height){
    if(!width||!height)return;
    if(!focus){camera.clearViewOffset();return;}
    const w=width*factor,h=height*factor;
    camera.setViewOffset(width,height,focus.x*width-w/2,focus.y*height-h/2,w,h);
  }
  function resize(width,height){
    if(!width||!height)return;
    const aspect=width/height;
    camera.aspect=aspect;
    camera.fov=frame?sceneVerticalFov(aspect,frame):aspect<1?68:62;
    applyZoom(width,height);
    camera.updateProjectionMatrix();
  }
  function refresh(){const {width,height}=size();applyZoom(width,height);invalidate();}
  function resetZoom(){focus=null;factor=1;onZoomChange(false);camera.clearViewOffset();invalidate();}
  function setZoomState({amount,x=.5,y=.5}){
    if(!Number.isFinite(amount)||!Number.isFinite(x)||!Number.isFinite(y))return;
    amount=Math.max(0,Math.min(1,amount));
    if(amount===0){if(focus)resetZoom();return;}
    factor=1-(1-crop())*amount;
    const wasZoomed=Boolean(focus);focus={x:clamp(x),y:clamp(y)};
    if(!wasZoomed)onZoomChange(true);refresh();
  }
  return {
    resize,
    setFrame(next){frame=next??null;const {width,height}=size();resize(width,height);invalidate();},
    get zoomed(){return focus!==null;},
    getZoomState:()=>({amount:(1-factor)/(1-crop()),x:focus?.x??.5,y:focus?.y??.5}),
    setZoomState,
    toggleZoom(x,y){
      if(focus){resetZoom();return;}
      if(!Number.isFinite(x)||!Number.isFinite(y))return;
      setZoomState({amount:1,x,y});
    },
    pan(dx,dy){
      const {width,height}=size();
      if(!focus||!width||!height||!Number.isFinite(dx)||!Number.isFinite(dy))return false;
      focus.x=clamp(focus.x-dx*factor/width);focus.y=clamp(focus.y-dy*factor/height);
      refresh();return true;
    },
    resetZoom,
  };
}

/** Three fixed viewpoints, derived from each scene's normal camera pose. */
export function cameraAnglePose(scene,index) {
  const [x,y,z]=scene.position, [tx,ty,tz]=scene.target;
  const angle=(index-1)*Math.PI/8;
  const dx=x-tx,dz=z-tz;
  return {position:[tx+dx*Math.cos(angle)+dz*Math.sin(angle),y,tz-dx*Math.sin(angle)+dz*Math.cos(angle)],target:[tx,ty,tz]};
}

/** Live camera mode. Transitions advance on the existing scene frame loop. */
export function createScenePhoto({game,view,enabled=()=>true,getScene,getConfig,onCancelInput=()=>{},reducedMotion=()=>false,duration=.6}){
  const panel=game.querySelector('#scene-photo'),image=game.querySelector('#scene-photo-image');
  const controls=game.querySelector('#scene-camera-controls');
  const photo=game.querySelector('#scene-photo-take');
  const prev=game.querySelector('#scene-camera-prev'),next=game.querySelector('#scene-camera-next');
  let original=null,index=1,motion=null;
  function clearPreview(){
    delete game.dataset.photoPreview;panel.hidden=true;image.width=1;image.height=1;
    photo.textContent='PHOTO';photo.setAttribute('aria-label','Take photo');
  }
  function pose(config){
    view.camera.position.set(...config.position);
    view.camera.lookAt(...config.target);
    view.camera.updateMatrixWorld();
    view.invalidate();
  }
  function lock(active){
    prev.disabled=photo.disabled=next.disabled=active;
    if(active)game.dataset.cameraTransition='true';else delete game.dataset.cameraTransition;
  }
  function finishClose(){
    controls.hidden=true;delete game.dataset.cameraMode;
    view.resetSceneZoom();pose(original);original=null;
  }
  function update(dt){
    if(!motion)return;
    motion.elapsed=Math.min(duration,motion.elapsed+Math.max(0,dt));
    const t=duration>0?motion.elapsed/duration:1;
    const k=t*t*(3-2*t),lerp=(a,b)=>a+(b-a)*k;
    pose({position:motion.from.map((v,i)=>lerp(v,motion.to.position[i])),target:motion.to.target});
    view.setSceneZoomState({amount:lerp(motion.zoom.amount,motion.amount),x:lerp(motion.zoom.x,.5),y:lerp(motion.zoom.y,.5)});
    if(t>=1){
      const closing=motion.closing;motion=null;
      if(closing)finishClose();
      lock(false);
    }
  }
  function transition(to,amount,closing=false){
    onCancelInput();clearPreview();lock(true);
    motion={from:view.camera.position.toArray(),to,zoom:view.getSceneZoomState(),amount,elapsed:0,closing};
    if(reducedMotion()||duration<=0)update(duration);
    else view.invalidate();
  }
  function select(value){
    if(!original||motion)return false;
    index=(value+3)%3;
    transition(cameraAnglePose(original,index),1);
    return true;
  }
  function close({animate=false}={}){
    if(!original)return;
    if(animate){
      if(motion?.closing)return;
      controls.hidden=true;
      transition(original,0,true);
    }else{
      motion=null;onCancelInput();clearPreview();finishClose();lock(false);
    }
  }
  function open(){
    if(original||!enabled())return false;
    const config=getConfig();if(!config)return false;
    original={position:[...config.position],target:[...config.target]};
    game.dataset.cameraMode='true';controls.hidden=false;index=1;
    return select(index);
  }
  function capture(){
    if(!original||motion)return false;
    if(game.dataset.photoPreview){clearPreview();view.invalidate();return true;}
    onCancelInput();
    try{
      if(!view.capture(getScene(),image))return false;
      game.dataset.photoPreview='true';panel.hidden=false;
      photo.textContent='LIVE';photo.setAttribute('aria-label','Return to live camera');
      return true;
    }catch(error){console.warn('Photo preview unavailable',error);return false;}
  }
  game.querySelector('#scene-camera').addEventListener('click',open);
  prev.addEventListener('click',()=>select(index-1));
  next.addEventListener('click',()=>select(index+1));
  photo.addEventListener('click',capture);
  game.querySelector('#scene-photo-back').addEventListener('click',()=>close({animate:true}));
  return {open,close,capture,select,update,get active(){return original!==null;},get transitioning(){return motion!==null;}};
}
