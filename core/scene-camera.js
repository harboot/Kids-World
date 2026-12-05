import { sceneVerticalFov } from './scene-framing.js';

/** Camera projection and bounded observation crop, independent of WebGL rendering. */
export function createSceneCamera(camera,{size,onZoomChange=()=>{},invalidate=()=>{},zoomFactor=.58}){
  if(!Number.isFinite(zoomFactor)||zoomFactor<=0||zoomFactor>=1)throw new RangeError('Invalid zoom factor');
  let focus=null,frame=null;
  const clamp=value=>Math.max(zoomFactor/2,Math.min(1-zoomFactor/2,value));
  function applyZoom(width,height){
    if(!width||!height)return;
    if(!focus){camera.clearViewOffset();return;}
    const w=width*zoomFactor,h=height*zoomFactor;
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
  function resetZoom(){focus=null;onZoomChange(false);camera.clearViewOffset();invalidate();}
  return {
    resize,
    setFrame(next){frame=next??null;const {width,height}=size();resize(width,height);invalidate();},
    get zoomed(){return focus!==null;},
    toggleZoom(x,y){
      if(focus){resetZoom();return;}
      if(!Number.isFinite(x)||!Number.isFinite(y))return;
      focus={x:clamp(x),y:clamp(y)};onZoomChange(true);refresh();
    },
    pan(dx,dy){
      const {width,height}=size();
      if(!focus||!width||!height||!Number.isFinite(dx)||!Number.isFinite(dy))return false;
      focus.x=clamp(focus.x-dx*zoomFactor/width);focus.y=clamp(focus.y-dy*zoomFactor/height);
      refresh();return true;
    },
    resetZoom,
  };
}

/** Photo preview owns its DOM state; scene/game controls provide current scene. */
export function createScenePhoto({game,view,onPause=()=>{},onBeforeCapture=()=>{},enabled=()=>true,getScene}){
  const panel=game.querySelector('#scene-photo'),image=game.querySelector('#scene-photo-image');
  function close(){
    delete game.dataset.photoPreview;panel.hidden=true;image.width=1;image.height=1;onPause();
  }
  function open(){
    if(!enabled())return false;
    onBeforeCapture();
    try{
      if(!view.capture(getScene(),image))return false;
      game.dataset.photoPreview='true';panel.hidden=false;onPause();return true;
    }catch(error){console.warn('Photo preview unavailable',error);return false;}
  }
  game.querySelector('#scene-camera').addEventListener('click',open);
  game.querySelector('#scene-photo-back').addEventListener('click',()=>{close();view.invalidate();});
  return {open,close};
}
