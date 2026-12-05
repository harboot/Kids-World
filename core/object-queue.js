// Sequential, scene-owned objects. Only the current item can be placed.
export function validateObjectQueue(entries, scene) {
  if(!Array.isArray(entries))throw new TypeError('Expected object queue');
  const ids=new Set(),objects=new Set();
  for(const item of entries){
    if(!item||typeof item.id!=='string'||!item.id.trim()||ids.has(item.id)||
      !item.object?.isObject3D||objects.has(item.object)||!item.surface?.isObject3D||
      typeof item.place!=='function')throw new TypeError('Invalid queued object');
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
    index=0;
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
    index++;onChange(current());return true;
  }
  function close(){
    if(closed)return;
    closed=true;
    // The scene owns these roots and resources. Never dispose them here.
    items.forEach((item,i)=>{if(i>=index)item.object.visible=initial[i].visible;});
    onChange(null);
  }
  reset();
  return {get current(){return current();},get remaining(){return closed?0:items.length-index;},place,reset,close};
}

/** Default ground-placement adapter, using the existing scene collision solver. */
export function createQueuedGroundItem({id,object,surface,placement,constrainPosition,margin=0,onPlaced=()=>{}}){
  return {id,object,surface,place(point){
    // Reject drops clearly outside the playable arena, not merely outside the terrain.
    const bounded=constrainPosition(point.clone(),margin);
    if(Math.hypot(bounded.x-point.x,bounded.z-point.z)>.65)return false;
    const result=placement.resolve(object,bounded,{margin});
    if(!result)return false;
    object.position.copy(object.parent.worldToLocal(result.clone()));
    onPlaced(object);return true;
  }};
}
