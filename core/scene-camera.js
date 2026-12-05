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

/** Three fixed viewpoints, derived from each scene's normal camera pose. */
export function cameraAnglePose(scene,index) {
  const [x,y,z]=scene.position, [tx,ty,tz]=scene.target;
  const angle=(index-1)*Math.PI/8;
  const dx=x-tx,dz=z-tz;
  return {position:[tx+dx*Math.cos(angle)+dz*Math.sin(angle),y,tz-dx*Math.sin(angle)+dz*Math.cos(angle)],target:[tx,ty,tz]};
}

/** Live camera mode, with a single in-memory photo preview. */
export function createScenePhoto({game,view,enabled=()=>true,getScene,getConfig,onCancelInput=()=>{}}){
  const panel=game.querySelector('#scene-photo'),image=game.querySelector('#scene-photo-image');
  const controls=game.querySelector('#scene-camera-controls');
  const photo=game.querySelector('#scene-photo-take'),counter=game.querySelector('#scene-camera-angle');
  let original=null,index=1;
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
  function select(next){
    if(!original)return false;
    onCancelInput();clearPreview();
    index=(next+3)%3;
    pose(cameraAnglePose(original,index));
    view.resetSceneZoom();view.toggleSceneZoom(.5,.5);
    counter.textContent=(index+1)+' / 3';
    return true;
  }
  function close(){
    if(!original)return;
    onCancelInput();clearPreview();controls.hidden=true;
    delete game.dataset.cameraMode;
    view.resetSceneZoom();pose(original);original=null;
  }
  function open(){
    if(original||!enabled())return false;
    const config=getConfig();if(!config)return false;
    original={position:[...config.position],target:[...config.target]};
    game.dataset.cameraMode='true';controls.hidden=false;
    return select(1);
  }
  function capture(){
    if(!original)return false;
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
  game.querySelector('#scene-camera-prev').addEventListener('click',()=>select(index-1));
  game.querySelector('#scene-camera-next').addEventListener('click',()=>select(index+1));
  photo.addEventListener('click',capture);
  game.querySelector('#scene-photo-back').addEventListener('click',close);
  return {open,close,capture,select,get active(){return original!==null;}};
}
