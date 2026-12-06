// Page-session state contains plain data only, never living scene graphs.
const queueIndices=new WeakMap(),introduced=new WeakSet(),tapped=new WeakMap();
export function getSceneTapped(scene){if(!tapped.has(scene))tapped.set(scene,new Set());return tapped.get(scene); }
export const getQueueIndex=entries=>queueIndices.get(entries);
export const setQueueIndex=(entries,index)=>queueIndices.set(entries,index);
export const clearQueueIndex=entries=>queueIndices.delete(entries);
export const hasSceneIntroCompleted=scene=>introduced.has(scene);
export const markSceneIntroCompleted=scene=>introduced.add(scene);

export function captureTransform(object){
  return {position:object.position.toArray(),quaternion:object.quaternion.toArray(),
    scale:object.scale.toArray(),visible:object.visible};
}
export function restoreTransform(object,state){
  object.position.fromArray(state.position);object.quaternion.fromArray(state.quaternion);
  object.scale.fromArray(state.scale);object.visible=state.visible;object.updateMatrixWorld(true);
}

export function captureSceneState(scene){
  const entries=scene.objectQueue??[],index=getQueueIndex(entries);
  if(index===undefined&&!hasSceneIntroCompleted(scene)&&(entries.length||!scene.captureState))return null;
  return {tapped:[...getSceneTapped(scene)],intro:hasSceneIntroCompleted(scene),queueIndex:index,
    items:entries.map(item=>({id:item.id,transform:captureTransform(item.object)})),
    custom:structuredClone(scene.captureState?.())};
}
export function restoreSceneState(scene,state){
  if(!state)return;
  const entries=scene.objectQueue??[];
  if(entries.length!==state.items.length||entries.some((item,i)=>item.id!==state.items[i].id))return;
  if(state.intro)markSceneIntroCompleted(scene);
  if(Array.isArray(state.tapped))tapped.set(scene,new Set(state.tapped));
  if(state.queueIndex!==undefined){
    setQueueIndex(entries,state.queueIndex);
    entries.forEach((item,i)=>restoreTransform(item.object,state.items[i].transform));
  }
  if(state.custom!==undefined)scene.restoreState?.(structuredClone(state.custom));
}

export function createSceneStateManager(){
  const areas=new Map();
  return {
    save(area,id,scene){
      const state=captureSceneState(scene);
      if(!state)return;
      if(!areas.has(area))areas.set(area,new Map());
      areas.get(area).set(id,state);
    },
    restore(area,id,scene){restoreSceneState(scene,areas.get(area)?.get(id));},
  };
}
