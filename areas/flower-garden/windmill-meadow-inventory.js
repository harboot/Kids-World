import {createObjectPlacement,createPlacedDragTarget} from '../../core/object-placement.js';
import {createMeadowModels} from './windmill-meadow-models.js';

// Major props reserve ground footprints; small flower/mushroom clusters may overlap.
export function addMeadowInventory(THREE,{scene,surface,template,ground,...models}){
  const factory=createMeadowModels(THREE,{scene,...models});
  const placement=createObjectPlacement(THREE,template.constrainPosition),records=[],shadows=[];
  const id='windmill-meadow';
  function add(key,object,x,z,r,{margin=r,overlap=false,shadow=null}={}){
    const constrain=(p,m=margin)=>template.constrainPosition(p,m);
    object.position.copy(constrain(new THREE.Vector3(x,0,z)));
    const target=overlap?{id:key,sceneId:id,object,dragSurface:surface,constrainPosition:p=>constrain(p)}:
      createPlacedDragTarget({id:key,sceneId:id,object,surface,placement,constrain,footprint:r,margin});
    records.push({target,home:object.position.clone(),constrain,margin,overlap});
    if(shadow)shadows.push({object,...shadow});
    return object;
  }
  add('meadow-windmill',factory.largeWindmill(),-5,-4.6,1.2,{margin:2,shadow:{rx:1.6,rz:4.0,dx:.45,dz:2.7}});
  add('meadow-pinwheels',factory.pinwheels(),4.8,1.25,1.18,{margin:1.1});
  add('meadow-sheep',factory.sheep(),-3.0,.35,.78,{shadow:{rx:.70,rz:1.15,dx:.12,dz:.52}});
  add('meadow-lamb',factory.sheep(true),-1.7,1.7,.52,{shadow:{rx:.48,rz:.77,dx:.08,dz:.35}});
  add('meadow-sunflowers-1',factory.sunflowers(1),-5.5,-.8,.9,{overlap:true});
  add('meadow-sunflowers-2',factory.sunflowers(2),6.5,-1.8,.9,{overlap:true});
  add('meadow-tree-1',factory.tree(1),-7.2,-3.7,.44,{margin:1.1,shadow:{rx:1.2,rz:2.7,dx:.3,dz:1.8}});
  add('meadow-tree-2',factory.tree(2),7.1,-4.9,.48,{margin:1.2,shadow:{rx:1.4,rz:3.1,dx:.35,dz:2}});
  add('meadow-swing-tree',factory.tree(0,true),3.5,-3.4,1.6,{margin:2,shadow:{rx:1.65,rz:3.4,dx:.45,dz:2.2}});
  add('meadow-kite-child',factory.kiteChild(),1.6,.4,.55,{margin:1.4,shadow:{rx:.35,rz:.95,dx:.1,dz:.65}});
  add('meadow-mushrooms',factory.mushrooms(),-3.5,2.5,.85,{overlap:true});
  add('meadow-flowers-butterfly',factory.flowers(),2.5,2.7,.85,{overlap:true});
  add("meadow-wind-chimes",factory.windChimes(),-5.6,1.4,.55,{shadow:{rx:.45,rz:1.5,dx:.15,dz:1}});
  add("meadow-scarecrow",factory.scarecrow(),.2,-3.8,.55,{shadow:{rx:.5,rz:1.7,dx:.15,dz:1}});
  add('meadow-windmill-2',factory.largeWindmill(),8,-6,1.2,{margin:2,shadow:{rx:1.6,rz:4.0,dx:.45,dz:2.7}});
  add('meadow-pinwheels-2',factory.pinwheels(),-7,2.4,1.18,{margin:1.1});
  add('meadow-sheep-2',factory.sheep(),2,-1.8,.78,{shadow:{rx:.70,rz:1.15,dx:.12,dz:.52}});
  add('meadow-mushrooms-2',factory.mushrooms(),5,-3,.85,{overlap:true});
  add('meadow-flowers-butterfly-2',factory.flowers(),-2,-3,.85,{overlap:true});
  add('meadow-wind-chimes-2',factory.windChimes(),6,1,.55,{shadow:{rx:.45,rz:1.5,dx:.15,dz:1}});
  const dragTargets=records.map(r=>r.target);
  const dropZone={id:'meadow-ground-drop',sceneId:id,object:surface,accepts:t=>dragTargets.includes(t),
    onDrop(t,hit){
      const rec=records.find(r=>r.target===t);if(!rec)return false;
      const p=rec.overlap?rec.constrain(hit.point.clone()):placement.resolve(t.object,hit.point,{margin:rec.margin,constrainPosition:rec.constrain});
      if(!p)return false;t.object.position.copy(p);t.object.updateMatrixWorld(true);return true;
    }};
  return {placement,dragTargets,dropZones:[dropZone],order:dragTargets.map(t=>t.id),shadows,
    reset(){for(const {target,home} of records)target.object.position.copy(home);}};
}
