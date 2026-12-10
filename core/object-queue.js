import { getQueueIndex, setQueueIndex, clearQueueIndex } from './scene-state.js';
// Sequential, scene-owned objects. Only the current item can be placed.
export function validateObjectQueue(entries, scene) {
  if(!Array.isArray(entries))throw new TypeError('Expected object queue');
  const ids=new Set(),objects=new Set();
  for(const item of entries){
    if(!item||typeof item.id!=='string'||!item.id.trim()||ids.has(item.id)||
      !item.object?.isObject3D||objects.has(item.object)||!item.surface?.isObject3D||
      typeof item.place!=='function'||(item.constrainPreview!==undefined&&typeof item.constrainPreview!=='function'))throw new TypeError('Invalid queued object');
    if(scene && (!belongs(item.object,scene)||!belongs(item.surface,scene)))throw new TypeError('Queued object must belong to its scene');
    ids.add(item.id);objects.add(item.object);
  }
  for(const object of objects)for(let parent=object.parent;parent;parent=parent.parent)
    if(objects.has(parent))throw new TypeError('Queued roots cannot contain other queued roots');
  return entries;
}
function belongs(object,scene){for(let node=object;node;node=node.parent)if(node===scene)return true;return false;}

export function createObjectQueue(entries,{onChange=()=>{}}={}){
  validateObjectQueue(entries);
  const items=entries.slice(),initial=items.map(item=>({position:item.object.position.clone(),visible:item.object.visible}));
  let index=0,closed=false;
  const current=()=>closed?null:items[index]??null;
  function reset(){
    if(closed)return;
    index=0;setQueueIndex(entries,index);
    items.forEach((item,i)=>{item.object.position.copy(initial[i].position);item.object.visible=false;item.object.updateMatrixWorld(true);});
    onChange(current());
  }
  function place(item,hit){
    if(!item||item!==current()||!hit?.point)return false;
    const before=item.object.position.clone();
    // Keep the object hidden until the scene accepts the placement.
    if(![hit.point.x,hit.point.y,hit.point.z].every(Number.isFinite))return false;
    if(item.place(hit.point.clone(),hit)===false){
      item.object.position.copy(before);item.object.visible=false;item.object.updateMatrixWorld(true);return false;
    }
    item.object.visible=true;item.object.updateMatrixWorld(true);
    index++;setQueueIndex(entries,index);onChange(current());return true;
  }
  // Test view: place every remaining item at the position it had when the queue was created (the
  // scene's assembled layout, as shown by its introduction), through the normal placement checks.
  // Stops at the first item the scene refuses, which stays current for the player. Returns how many were placed.
  function placeAll(){
    let placed=0;
    for(let item=current();item;item=current()){
      const home=initial[items.indexOf(item)].position,parent=item.object.parent;
      parent?.updateWorldMatrix(true,false);
      const point=parent?parent.localToWorld(home.clone()):home.clone();
      if(!place(item,{point}))break;
      placed++;
    }
    return placed;
  }
  function close(){
    if(closed)return;
    closed=true;clearQueueIndex(entries);
    // The scene owns these roots and resources. Never dispose them here.
    items.forEach((item,i)=>{if(i>=index)item.object.visible=initial[i].visible;});
    onChange(null);
  }
  const saved=getQueueIndex(entries);
  if(saved===undefined)reset();
  else {index=saved;onChange(current());}
  return {get current(){return current();},get remaining(){return closed?0:items.length-index;},place,placeAll,reset,close};
}

/** Scene authors supply only the ordered draggable IDs; existing drop zones own
 * collision, actor homes and other scene-specific placement behavior. */
export function createObjectQueueFromDragTargets({order,dragTargets,dropZones,surface,constrainPosition}){
  if(!Array.isArray(order)||!Array.isArray(dragTargets)||!Array.isArray(dropZones)||
    typeof constrainPosition!=='function')
    throw new TypeError('Invalid object queue configuration');
  const targets=new Map(dragTargets.map(target=>[target.id,target]));
  if(targets.size!==dragTargets.length)throw new TypeError('Duplicate drag target ID');
  const entries=order.map(id=>{
    const target=targets.get(id);
    if(!target)throw new TypeError('Unknown queued drag target: '+id);
    const ground=surface??target.inventorySurface??target.dragSurface;
    return {id,object:target.object,surface:ground,silent:target.silent,
      constrainPreview:point=>{if(target.constrainPosition){if(target.constrainPosition(point)===null)return null;}else constrainPosition(point,0);return point;},
      place(point,hit){
      const bounded=constrainPosition(point.clone(),0);
      const zone=dropZones.find(z=>z.object===ground&&z.accepts(target));
      return zone?zone.onDrop(target,{...hit,point:bounded}):false;
    }};
  });
  return validateObjectQueue(entries);
}

/** Default ground-placement adapter, using the existing scene collision solver. */
export function createQueuedGroundItem({id,object,surface,placement,constrainPosition,margin=0,onPlaced=()=>{}}){
  return {id,object,surface,constrainPreview:point=>constrainPosition(point,margin),place(point){
    // Clamp to the arena, then use the same collision solver as ordinary placement.
    const bounded=constrainPosition(point.clone(),margin);
    const result=placement.resolve(object,bounded,{margin});
    if(!result)return false;
    object.position.copy(object.parent.worldToLocal(result.clone()));
    onPlaced(object);return true;
  }};
}

