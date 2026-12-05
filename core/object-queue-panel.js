import { createObjectQueue } from './object-queue.js';

/** A single real 3D drag proxy in the active scene; the queued root stays hidden until accepted. */
export function createObjectQueuePanel(THREE,{game,canvas,camera,view,enabled,onAccepted=()=>{}}){
  const box=game.querySelector('#object-queue'),preview=game.querySelector('#object-queue-preview'),
    hand=game.querySelector('#object-queue-hand');
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),listeners=new AbortController();
  const opts={signal:listeners.signal},queues=new WeakMap();
  let entries=null,queue=null,press=null,proxy=null,hintFrame=null;
  function removeProxy(){
    if(!proxy)return;
    proxy.removeFromParent();
    proxy.traverse(node=>{if(node.isInstancedMesh)node.dispose();});
    proxy=null;view.invalidate();
  }
  function cancelHint(){
    if(hintFrame!==null)cancelAnimationFrame(hintFrame);
    hintFrame=null;hand.hidden=true;
    if(!press)removeProxy();
  }
  function cancel(){
    const id=press?.id;press=null;cancelHint();removeProxy();
    if(id!==undefined&&box.hasPointerCapture?.(id)){try{box.releasePointerCapture(id);}catch{}}
  }
  function show(item){
    cancel();view.cancelObjectPreview();
    box.hidden=!item;preview.width=1;preview.height=1;
    if(!item)return;
    box.setAttribute('aria-label','Drag next object to the play area');
    view.requestObjectPreview(item.object,preview);
  }
  function mount(next=[]){
    cancel();entries=next;queue=null;
    if(next.length){
      queue=queues.get(next);
      if(!queue){queue=createObjectQueue(next,{onChange:item=>{if(entries===next)show(item);}});queues.set(next,queue);}
      else show(queue.current);
    }else show(null);
  }
  function rayHit(item,x,y,requireCanvas=false){
    const b=canvas.getBoundingClientRect();
    if(!b.width||!b.height||x<b.left||x>b.left+b.width||y<b.top||y>b.top+b.height)return null;
    if(requireCanvas){
      const under=game.ownerDocument?.elementFromPoint?.(x,y);
      if(under&&under!==canvas)return null;
    }
    ndc.set((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2);
    camera.updateWorldMatrix(true,false);item.surface.updateWorldMatrix(true,true);
    ray.setFromCamera(ndc,camera);
    return ray.intersectObject(item.surface,true)[0]??null;
  }
  function moveProxy(item,x,y){
    if(!proxy){
      proxy=item.object.clone(true);proxy.name='Queue placement preview';
      item.object.parent.add(proxy);
    }
    const hit=rayHit(item,x,y);
    // On terrain use the scene's true scale; otherwise stay under the pointer
    // on the camera ray, so the model can travel through the sky toward the ground.
    const b=canvas.getBoundingClientRect();
    if(!b.width||!b.height){proxy.visible=false;return;}
    ndc.set((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2);
    ray.setFromCamera(ndc,camera);
    const point=hit?.point??ray.ray.at(8,new THREE.Vector3());
    proxy.position.copy(proxy.parent.worldToLocal(point.clone()));
    proxy.visible=true;proxy.updateMatrixWorld(true);view.invalidate();
  }
  function hint(){
    if(!entries||!queue?.current||queue.remaining!==entries.length||hintFrame!==null||press||!enabled()||typeof requestAnimationFrame!=='function')return;
    if(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    const source=box.getBoundingClientRect(),b=canvas.getBoundingClientRect(),item=queue.current;
    if(!source.width||!b.width)return;
    const x0=source.left+source.width/2,y0=source.top+source.height/2,x1=b.left+b.width*.48,y1=b.top+b.height*.68;
    let start;
    const gesture=1800,burst=gesture*3,rest=5000;
    function tick(time){
      if(!enabled()||queue?.current!==item||press){cancelHint();return;}
      start??=time;
      const elapsed=(time-start)%(burst+rest),step=elapsed%gesture;
      // Three hand-only gestures, then a five-second quiet interval.
      hand.hidden=elapsed>=burst||step>=1500;
      if(!hand.hidden){
        const t=Math.max(0,Math.min(1,(step-300)/1000)),ease=t*t*(3-2*t);
        hand.style.left=(x0+(x1-x0)*ease)+'px';hand.style.top=(y0+(y1-y0)*ease)+'px';
      }
      hintFrame=requestAnimationFrame(tick);
    }
    hintFrame=requestAnimationFrame(tick);
  }
  box.addEventListener('pointerdown',event=>{
    if(!queue?.current||!enabled()||press||event.button!==0||event.isPrimary===false)return;
    if(preview.width<=1)return;
    cancelHint();
    press={id:event.pointerId,item:queue.current};
    box.setPointerCapture?.(event.pointerId);moveProxy(press.item,event.clientX,event.clientY);event.preventDefault();
  },opts);
  box.addEventListener('pointermove',event=>{if(press?.id===event.pointerId){if(!enabled())cancel();else moveProxy(press.item,event.clientX,event.clientY);}},opts);
  box.addEventListener('pointerup',event=>{
    if(press?.id!==event.pointerId)return;
    const {item}=press;cancel();
    if(!enabled()||queue?.current!==item)return;
    const hit=rayHit(item,event.clientX,event.clientY,true);
    if(hit&&queue.place(item,hit)){onAccepted();view.invalidate();}
  },opts);
  for(const name of ['pointercancel','lostpointercapture'])box.addEventListener(name,event=>{if(press?.id===event.pointerId)cancel();},opts);
  return {mount,cancel,hint,dispose(){cancel();queue?.close();mount();listeners.abort();},get dragging(){return press!==null;}};
}
