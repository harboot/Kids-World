// Conservative portal clipping for explicitly enclosed rooms. Render-only.
const rooms = new WeakMap();
export function registerRoomOcclusion(THREE, scene, room, objects, portals, bounds, { allowShadowCasters = false } = {}) {
  room.updateWorldMatrix(true,true);
  const matrix=room.matrixWorld.clone(), inverse=matrix.clone().invert();
  const apertures=portals.map(p=>{
    const [x0,y0,z0]=p.min,[x1,y1,z1]=p.max;
    const roof=p.kind==='roof', z=(z0+z1)/2, y=(y0+y1)/2;
    const corners=(roof?[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]]:
      [[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]]).map(v=>new THREE.Vector3(...v).applyMatrix4(matrix));
    return {kind:roof?'roof':'front', corners, center:corners.reduce((a,b)=>a.add(b),new THREE.Vector3()).multiplyScalar(.25),
      box:new THREE.Box3(new THREE.Vector3(...p.min),new THREE.Vector3(...p.max)).applyMatrix4(matrix),
      planes:Array.from({length:4},()=>new THREE.Plane()), z, y};
  });
  const meshes=[];
  for(const root of objects)root.traverse(object=>{
    if(object.isMesh && (allowShadowCasters || !object.castShadow) && !object.isSkinnedMesh &&
       !object.isBatchedMesh && !object.morphTargetInfluences && object.frustumCulled)meshes.push(object);
  });
  if(!rooms.has(scene)) rooms.set(scene,{entries:[],frustum:new THREE.Frustum(),projection:new THREE.Matrix4(),
    eye:new THREE.Vector3(),local:new THREE.Vector3(),sphere:new THREE.Sphere(),localSphere:new THREE.Sphere()});
  rooms.get(scene).entries.push({objects,meshes,apertures,inverse,bounds});
}
function nearRoom(entry,eye) {
  const b=entry.bounds;
  return eye.y>=b.height-.75 || (Math.abs(eye.x)<=b.width/2+2 && Math.abs(eye.z)<=b.depth/2+2);
}
function activePortals(entry,eye,frustum) {
  return entry.apertures.filter(p=>(p.kind==='roof'?eye.y>=p.y-.75:eye.z>=p.z-.75)&&frustum.intersectsBox(p.box));
}
function prepareCone(portal,eye) {
  for(let i=0;i<4;i++){
    const plane=portal.planes[i].setFromCoplanarPoints(eye,portal.corners[i],portal.corners[(i+1)%4]);
    if(plane.normal.lengthSq()<.5)return false;
    if(plane.distanceToPoint(portal.center)<0)plane.negate();
  }
  return true;
}
function meshSphere(mesh,state,entry) {
  // Dynamic instancing can have stale bounds; keep it visible unless explicitly
  // static (default usage). Ordinary animated meshes use current world matrices.
  if(mesh.isInstancedMesh && mesh.instanceMatrix.usage!==35044)return false;
  if(mesh.isInstancedMesh){if(!mesh.boundingSphere)mesh.computeBoundingSphere();}
  else if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
  const source=mesh.isInstancedMesh?mesh.boundingSphere:mesh.geometry.boundingSphere;
  if(!source||!Number.isFinite(source.radius))return false;
  state.sphere.copy(source).applyMatrix4(mesh.matrixWorld);
  state.localSphere.copy(state.sphere).applyMatrix4(entry.inverse);
  const {center:c,radius:r}=state.localSphere,b=entry.bounds;
  // Do not cull geometry protruding outside the room envelope.
  return Number.isFinite(r)&&Math.abs(c.x)+r<=b.width/2+.5&&Math.abs(c.z)+r<=b.depth/2+.5&&
    c.y-r>=-.75&&c.y+r<=b.height+.25;
}
export function withRoomOcclusion(scene,camera,render,stats) {
  const state=rooms.get(scene);
  if(stats){stats.total=state?.entries.length??0;stats.culled=0;stats.meshes=0;}
  if(!state||!camera?.isPerspectiveCamera)return render();
  camera.updateWorldMatrix(true,false);
  state.eye.setFromMatrixPosition(camera.matrixWorld);
  state.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  state.frustum.setFromProjectionMatrix(state.projection);
  const hidden=[];
  try{
    // World matrices must reflect the latest gameplay poses before clipping.
    scene.updateMatrixWorld();
    for(const entry of state.entries){
      state.local.copy(state.eye).applyMatrix4(entry.inverse);
      if(nearRoom(entry,state.local))continue;
      // Restore the room-level rejection from Phase 3.3 before fine clipping.
      // Direction filtering is safe for interior bounds, but not for an
      // arbitrary root with geometry that may extend beyond the room.
      if (!entry.apertures.some(p=>state.frustum.intersectsBox(p.box))) {
        let removed=0;
        for(const root of entry.objects){
          if(!root.visible)continue;
          root.visible=false;hidden.push(root);removed++;
        }
        if(stats&&removed){stats.culled++;stats.meshes+=entry.meshes.length;}
        continue;
      }
      const portals=activePortals(entry,state.local,state.frustum);
      if(portals.some(p=>!prepareCone(p,state.eye)))continue;
      let removed=0,remaining=0;
      for(const mesh of entry.meshes){
        if(!mesh.visible || !mesh.layers.test(camera.layers))continue;
        let ancestor=mesh.parent, visible=true;
        while(ancestor){if(!ancestor.visible){visible=false;break;}ancestor=ancestor.parent;}
        if(!visible)continue;
        // Avoid work for meshes already outside the native camera frustum.
        if(!meshSphere(mesh,state,entry)){remaining++;continue;}
        const sphere=state.sphere;
        if(!state.frustum.intersectsSphere(sphere))continue;
        if(portals.some(p=>p.planes.every(plane=>plane.distanceToPoint(sphere.center)>=-sphere.radius-.15))){
          remaining++;continue;
        }
        hidden.push(mesh);mesh.visible=false;removed++;
      }
      if(stats){stats.meshes+=removed;if(!remaining&&removed)stats.culled++;}
    }
    return render();
  }finally{for(const mesh of hidden)mesh.visible=true;}
}
