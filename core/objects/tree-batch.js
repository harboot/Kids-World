import { createTreeGeometries, renderTree, treeSpecies } from './trees.js';
import { createStaticObjectBatch } from './static-batch.js';

export function createTreeBatch(THREE,scene,{collide=()=>{},cellSize=32}={}){
 return createStaticObjectBatch(THREE,scene,{
   collide,cellSize,name:'Shared tree',createGeometries:createTreeGeometries,
   validate({x,z,size=4,species='oak',variant=0,base=0}){
     if(![x,z,size,variant,base].every(Number.isFinite)||size<=0||!treeSpecies.includes(species))
       throw new RangeError('Invalid shared tree configuration');
   },
   render(kit,{x,z,size=4,species='oak',variant=0,base=0,planter=false}){
     renderTree(kit,x,z,size,variant,base,species,{planter});
   },
 });
}
