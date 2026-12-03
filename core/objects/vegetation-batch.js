import { createStaticObjectBatch } from './static-batch.js';
import { createVegetationGeometries, renderFlower, renderShrub, renderGrass, flowerSpecies, shrubSpecies, grassSpecies } from './vegetation.js';

const models={flower:[flowerSpecies,renderFlower],shrub:[shrubSpecies,renderShrub],grass:[grassSpecies,renderGrass]};
export function createVegetationBatch(THREE,scene,{collide=()=>{},cellSize=32}={}){
 return createStaticObjectBatch(THREE,scene,{
   collide,cellSize,name:'Shared vegetation',createGeometries:createVegetationGeometries,
   validate({kind,x,z,size=1,base=0,variant=0,yaw=0,species}){
     if(!Object.hasOwn(models,kind)||!models[kind][0].includes(species)||![x,z,size,base,variant,yaw].every(Number.isFinite)||size<=0)
       throw new RangeError('Invalid shared vegetation configuration');
   },
   render(kit,options){models[options.kind][1](kit,options);},
 });
}
