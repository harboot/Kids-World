import { registerDistanceBatch, spatialBuckets } from '../object-distance.js';

// Create once per area visit. Scene-owned resources are disposed by the world manager.
export function createStaticObjectBatch(THREE,scene,{createGeometries,render,validate,name,cellSize=32,collide=()=>{}}){
 if(!Number.isFinite(cellSize)||cellSize<=0)throw new RangeError('Invalid tree batch cell size');
 const entries=new Map(), transform=new THREE.Object3D();
 let finished=false;
 function part(shape,color,x,y,z,w,h,d,{yaw=0,pitch=0,roll=0,cutoff=0}={}){
   const key=shape+':'+cutoff;
   if(!entries.has(key))entries.set(key,{shape,cutoff,parts:[]});
   transform.position.set(x,y,z);transform.rotation.set(pitch,yaw,roll,'YXZ');
   transform.scale.set(w,h,d);transform.updateMatrix();
   entries.get(key).parts.push({x,z,color,matrix:transform.matrix.clone()});
 }
 return {
   add(options){
     if(finished)throw new Error(name+' batch already finished');
     validate(options);
     render({part,collide:options.collision===false?()=>{}:collide},options);
   },
   finish(){
     if(finished)return [];
     finished=true;if(!entries.size)return [];
     const geometries=createGeometries(THREE),material=new THREE.MeshLambertMaterial({flatShading:true});
     const tint=new THREE.Color(),meshes=[],used=new Set();
     for(const {shape,cutoff,parts} of entries.values()){
       used.add(shape);
       for(const bucket of spatialBuckets(parts,p=>[p.x,p.z],cellSize)){
         const mesh=new THREE.InstancedMesh(geometries[shape],material,bucket.length);
         mesh.name=name+' '+shape+' instances';
         bucket.forEach((i,slot)=>{const p=parts[i];mesh.setMatrixAt(slot,p.matrix);mesh.setColorAt(slot,tint.set(p.color));});
         mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;scene.add(mesh);
         if(cutoff)registerDistanceBatch(scene,mesh,cutoff);else mesh.computeBoundingSphere();
         meshes.push(mesh);
       }
     }
     for(const [shape,geo] of Object.entries(geometries))if(!used.has(shape))geo.dispose();
     entries.clear();return meshes;
   }
 };
}
