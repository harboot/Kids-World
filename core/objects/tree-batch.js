import { createTreeGeometries, renderTree, treeSpecies } from './trees.js';
import { registerDistanceBatch, spatialBuckets } from '../object-distance.js';

// Create once per area visit. Scene-owned resources are disposed by the world manager.
export function createTreeBatch(THREE,scene,{collide=()=>{},cellSize=32}={}){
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
   add({x,z,size=4,species='oak',variant=0,base=0,planter=false,collision=true}){
     if(finished)throw new Error('Tree batch already finished');
     if(![x,z,size,variant,base].every(Number.isFinite)||size<=0||!treeSpecies.includes(species))
       throw new RangeError('Invalid shared tree configuration');
     renderTree({part,collide:collision?collide:()=>{}},x,z,size,variant,base,species,{planter});
   },
   finish(){
     if(finished)return [];
     finished=true;if(!entries.size)return [];
     const geometries=createTreeGeometries(THREE),material=new THREE.MeshLambertMaterial({flatShading:true});
     const tint=new THREE.Color(),meshes=[],used=new Set();
     for(const {shape,cutoff,parts} of entries.values()){
       used.add(shape);
       for(const bucket of spatialBuckets(parts,p=>[p.x,p.z],cellSize)){
         const mesh=new THREE.InstancedMesh(geometries[shape],material,bucket.length);
         mesh.name='Shared tree '+shape+' instances';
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
