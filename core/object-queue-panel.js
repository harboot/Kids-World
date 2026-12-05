import { createObjectQueue } from './object-queue.js';

/** HUD adapter: the preview follows the pointer; the actual model is revealed only on a valid drop. */
export function createObjectQueuePanel(THREE,{game,canvas,camera,view,enabled,onAccepted=()=>{}}){
  const box=game.querySelector('#object-queue'),preview=game.querySelector('#object-queue-preview'),
    ghost=game.querySelector('#object-queue-ghost');
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),listeners=new AbortController();
  const opts={signal:listeners.signal};
  let queue=null,press=null;
  function cancel(){
    const id=press?.id;press=null;ghost.hidden=true;
    if(id!==undefined&&box.hasPointerCapture?.(id)){try{box.releasePointerCapture(id);}catch{}}
  }
  function show(item){
    cancel();view.cancelObjectPreview();
    box.hidden=!item;preview.width=1;preview.height=1;
    if(!item)return;
    box.setAttribute('aria-label','Drag next object to the play area');
    view.requestObjectPreview(item.object,preview);
  }
  function mount(entries=[]){
    queue?.close();queue=null;
    if(entries.length)queue=createObjectQueue(entries,{onChange:show});
    else show(null);
  }
  function moveGhost(event){
    ghost.style.left=event.clientX+'px';ghost.style.top=event.clientY+'px';
  }
  box.addEventListener('pointerdown',event=>{
    if(!queue?.current||!enabled()||press||event.button!==0||event.isPrimary===false)return;
    if(preview.width<=1)return;
    const ctx=ghost.getContext('2d');if(!ctx)return;
    ghost.width=preview.width;ghost.height=preview.height;ctx.drawImage(preview,0,0);
    press={id:event.pointerId,item:queue.current};
    box.setPointerCapture?.(event.pointerId);ghost.hidden=false;moveGhost(event);event.preventDefault();
  },opts);
  box.addEventListener('pointermove',event=>{if(press?.id===event.pointerId){if(!enabled())cancel();else moveGhost(event);}},opts);
  box.addEventListener('pointerup',event=>{
    if(press?.id!==event.pointerId)return;
    const {item}=press;cancel();
    if(!enabled()||queue?.current!==item)return;
    const b=canvas.getBoundingClientRect(),x=event.clientX,y=event.clientY;
    if(!b.width||!b.height||x<b.left||x>b.left+b.width||y<b.top||y>b.top+b.height)return;
    // Pointer capture routes events to the box even over HUD; only accept the game canvas.
    const under=game.ownerDocument?.elementFromPoint?.(x,y);
    if(under&&under!==canvas)return;
    ndc.set((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2);
    camera.updateWorldMatrix(true,false);item.surface.updateWorldMatrix(true,true);
    ray.setFromCamera(ndc,camera);
    const hit=ray.intersectObject(item.surface,true)[0];
    if(hit&&queue.place(item,hit)){onAccepted();view.invalidate();}
  },opts);
  for(const name of ['pointercancel','lostpointercapture'])box.addEventListener(name,event=>{if(press?.id===event.pointerId)cancel();},opts);
  return {mount,cancel,reset(){queue?.reset();},dispose(){mount();listeners.abort();},get dragging(){return press!==null;}};
}
