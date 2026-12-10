import {createObjectInventory} from '../../core/object-inventory.js';
import {createMeadowModels} from './windmill-meadow-models.js';

// Major props reserve ground footprints; small flower/mushroom clusters may overlap.
export function addMeadowInventory(THREE,{scene,surface,template,ground,...models}){
  const factory=createMeadowModels(THREE,{scene,...models});
  const inventory=createObjectInventory(THREE,{sceneId:'windmill-meadow',surface,constrainPosition:template.constrainPosition,zoneId:'meadow-ground-drop'});
  const add=(key,object,options)=>inventory.add(key,object,options).object;
  add('meadow-windmill',factory.largeWindmill(),{x:-5,z:-4.6,footprint:1.2,margin:2,shadow:{rx:1.6,rz:4.0,dx:.45,dz:2.7}});
  add('meadow-pinwheels',factory.pinwheels(),{x:4.8,z:1.25,footprint:1.18,margin:1.1});
  add('meadow-sheep',factory.sheep(),{x:-3.0,z:.35,footprint:.78,shadow:{rx:.70,rz:1.15,dx:.12,dz:.52}});
  add('meadow-lamb',factory.sheep(true),{x:-1.7,z:1.7,footprint:.52,shadow:{rx:.48,rz:.77,dx:.08,dz:.35}});
  add('meadow-sunflowers-1',factory.sunflowers(1),{x:-5.5,z:-.8,footprint:.9,overlap:true});
  add('meadow-sunflowers-2',factory.sunflowers(2),{x:6.5,z:-1.8,footprint:.9,overlap:true});
  add('meadow-tree-1',factory.tree(1),{x:-7.2,z:-3.7,footprint:.44,margin:1.1,shadow:{rx:1.2,rz:2.7,dx:.3,dz:1.8}});
  add('meadow-tree-2',factory.tree(2),{x:7.1,z:-4.9,footprint:.48,margin:1.2,shadow:{rx:1.4,rz:3.1,dx:.35,dz:2}});
  add('meadow-swing-tree',factory.tree(0,true),{x:3.5,z:-3.4,footprint:1.6,margin:2,shadow:{rx:1.65,rz:3.4,dx:.45,dz:2.2}});
  add('meadow-kite-child',factory.kiteChild(),{x:1.6,z:.4,footprint:.55,margin:1.4,shadow:{rx:.35,rz:.95,dx:.1,dz:.65}});
  add('meadow-mushrooms',factory.mushrooms(),{x:-3.5,z:2.5,footprint:.85,overlap:true});
  add('meadow-flowers-butterfly',factory.flowers(),{x:2.5,z:2.7,footprint:.85,overlap:true});
  add("meadow-wind-chimes",factory.windChimes(),{x:-5.6,z:1.4,footprint:.55,shadow:{rx:.45,rz:1.5,dx:.15,dz:1}});
  add("meadow-scarecrow",factory.scarecrow(),{x:.2,z:-3.8,footprint:.55,shadow:{rx:.5,rz:1.7,dx:.15,dz:1}});
  add('meadow-windmill-2',factory.largeWindmill(),{x:8,z:-6,footprint:1.2,margin:2,shadow:{rx:1.6,rz:4.0,dx:.45,dz:2.7}});
  add('meadow-pinwheels-2',factory.pinwheels(),{x:-7,z:2.4,footprint:1.18,margin:1.1});
  add('meadow-sheep-2',factory.sheep(),{x:2,z:-1.8,footprint:.78,shadow:{rx:.70,rz:1.15,dx:.12,dz:.52}});
  add('meadow-mushrooms-2',factory.mushrooms(),{x:5,z:-3,footprint:.85,overlap:true});
  add('meadow-flowers-butterfly-2',factory.flowers(),{x:-2,z:-3,footprint:.85,overlap:true});
  add('meadow-wind-chimes-2',factory.windChimes(),{x:6,z:1,footprint:.55,shadow:{rx:.45,rz:1.5,dx:.15,dz:1}});
  return {placement:inventory.placement,dragTargets:inventory.dragTargets,dropZones:inventory.dropZones,order:inventory.order,shadows:inventory.shadows,
    reset:inventory.reset};
}
