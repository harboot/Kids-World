import { createObjectQueue } from './object-queue.js';
import { getQueueIndex } from './scene-state.js';
import { createTutorialEngine, rectCenter } from './tutorial.js';

/** A single real 3D drag proxy in the active scene; the queued root stays hidden until accepted. */
export function createObjectQueuePanel(THREE,{game,canvas,camera,view,enabled,guideEnabled=()=>true,onAccepted=()=>{},testView=()=>false}){
  const box=game.querySelector('#object-queue'),preview=game.querySelector('#object-queue-preview'),
    hand=game.querySelector('#object-queue-hand'),skip=game.querySelector('#object-queue-skip'),floating=game.querySelector('#object-queue-drag-preview');
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),guidePoint=new THREE.Vector3(),listeners=new AbortController();
  const opts={signal:listeners.signal},queues=new WeakMap();
  const tutorial=createTutorialEngine({hand});
  let entries=null,queue=null,press=null,proxy=null, tutorialOptions;
  function removeProxy(){
    if(!proxy)return;
    proxy.removeFromParent();
    proxy.traverse(node=>{if(node.isInstancedMesh)node.dispose();});
    proxy=null;view.invalidate();
  }
  function cancel(){
    const previous=press;press=null;
    if(previous?.moving)previous.item.onDragState?.(false);
    const id=previous?.id;tutorial.cancel();removeProxy();
    if(floating)floating.hidden=true;
    if(id!==undefined&&box.hasPointerCapture?.(id)){try{box.releasePointerCapture(id);}catch{}}
  }
  function show(item){
    cancel();view.cancelObjectPreview();
    box.hidden=!item;if(skip)skip.hidden=!item;preview.width=1;preview.height=1;
    if(!item)return;
    const name = item.object.name || 'next object';
    box.setAttribute('aria-label', 'Drag ' + name + (item.wallMount ? ' to its wall mount' : ' to the play area'));
    if (item.wallMount) box.setAttribute('data-wall-item', '');
    else box.removeAttribute?.('data-wall-item');
    view.requestObjectPreview(item.object,preview);
  }
  function mount(next=[],options){
    cancel();entries=next;queue=null;tutorialOptions=options;
    if(next.length){
      queue=queues.get(next);
      if(!queue){
        const fresh=getQueueIndex(next)===undefined;
        queue=createObjectQueue(next,{onChange:item=>{if(entries===next)show(item);}});queues.set(next,queue);
        // ?view=test: a scene with nothing arranged yet starts with every box item already placed.
        if(fresh&&testView()){queue.placeAll();view.invalidate();}
      }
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
    const hit=ray.intersectObject(item.surface,true)[0];
    // A release over the playable canvas may miss the terrain (e.g. sky).
    // Use the same ray fallback as the 3D preview for constrained queue entries.
    return hit??(requireCanvas&&!item.requireSurfaceHit&&item.constrainPreview?{point:ray.ray.at(8,new THREE.Vector3())}:null);
  }
  function showFloating(x,y){
    if (!floating) return;
    if (!press.previewCopied) {
      const output = floating.getContext?.('2d');
      if (!output || preview.width <= 1 || preview.height <= 1) return;
      floating.width = preview.width;
      floating.height = preview.height;
      output.drawImage(preview,0,0);
      press.previewCopied = true;
    }
    floating.style.left = `${x}px`;
    floating.style.top = `${y}px`;
    floating.hidden = false;
  }
  function moveProxy(item,x,y){
    const hit=rayHit(item,x,y,item.requireSurfaceHit);
    // Surface-bound items still give immediate pickup feedback over the box,
    // HUD and other invalid regions. Only valid surfaces receive a scene proxy.
    function rejectPreview(){
      if (proxy?.visible) {proxy.visible=false;view.invalidate();}
      if (item.requireSurfaceHit) showFloating(x,y);
    }
    const b=canvas.getBoundingClientRect();
    if(!b.width||!b.height||(item.requireSurfaceHit&&!hit)){rejectPreview();return;}
    ndc.set((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2);
    ray.setFromCamera(ndc,camera);
    const point=hit?.point??ray.ray.at(8,new THREE.Vector3());
    if(item.constrainPreview?.(point)===null){rejectPreview();return;}
    if (floating) floating.hidden = true;
    if(!proxy){
      proxy=item.object.clone(true);proxy.name='Queue placement preview';
      item.object.parent.add(proxy);
    }
    proxy.position.copy(proxy.parent.worldToLocal(point.clone()));
    proxy.quaternion.copy(item.object.quaternion);
    proxy.visible=true;proxy.updateMatrixWorld(true);view.invalidate();
  }
  const needsGuide=()=>tutorialOptions!==false&&Boolean(entries&&queue?.current);
  function hint(){
    if(!needsGuide()||tutorial.running||press||!enabled()||!guideEnabled())return;
    const item=queue.current;
    tutorial.start({
      ...tutorialOptions,gesture:'drag',resolvePoints(){
        const source=box.getBoundingClientRect(),b=canvas.getBoundingClientRect();
        if(box.hidden||!source.width||!source.height||!b.width||!b.height)return null;
        const from = rectCenter(source);
        if (!item.wallMount) return { from, to: { x: b.left + b.width * .48, y: b.top + b.height * .68 } };
        camera.updateWorldMatrix(true, false);
        item.surface.getWorldPosition(guidePoint).project(camera);
        if (Math.abs(guidePoint.x) > 1 || Math.abs(guidePoint.y) > 1 || Math.abs(guidePoint.z) > 1) return null;
        return { from, to: { x: b.left + (guidePoint.x + 1) * b.width / 2, y: b.top + (1 - guidePoint.y) * b.height / 2 } };
      },
      enabled:()=>enabled()&&guideEnabled()&&!press,completed:()=>queue?.current!==item,
    });
  }
  // SKIP: place every remaining box item in the scene's assembled layout (same as the test view / introduction).
  skip?.addEventListener('click',()=>{
    if(!queue?.current||!enabled()||press)return;
    tutorial.cancel();
    if(queue.placeAll()>0)view.invalidate();
  },opts);
  box.addEventListener('pointerdown',event=>{
    if(!queue?.current||!enabled()||press||event.button!==0||event.isPrimary===false)return;
    if(preview.width<=1)return;
    tutorial.cancel();
    press={id:event.pointerId,item:queue.current,x:event.clientX,y:event.clientY,moving:false};
    box.setPointerCapture?.(event.pointerId);moveProxy(press.item,event.clientX,event.clientY);event.preventDefault();
  },opts);
  box.addEventListener('pointermove',event=>{
    if(press?.id!==event.pointerId)return;
    if(!enabled()){cancel();return;}
    if(!press.moving&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>=4){
      press.moving=true;press.item.onDragState?.(true);
    }
    moveProxy(press.item,event.clientX,event.clientY);
  },opts);
  box.addEventListener('pointerup',event=>{
    if(press?.id!==event.pointerId)return;
    const {item}=press;cancel();
    if(!enabled()||queue?.current!==item)return;
    const hit=rayHit(item,event.clientX,event.clientY,true);
    if(hit&&queue.place(item,hit)){onAccepted(item);view.invalidate();}
  },opts);
  for(const name of ['pointercancel','lostpointercapture'])box.addEventListener(name,event=>{if(press?.id===event.pointerId)cancel();},opts);
  return {mount,cancel,hint,dispose(){cancel();queue?.close();mount();listeners.abort();},get dragging(){return press!==null;},get guiding(){return tutorial.running;}};
}
