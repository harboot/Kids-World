import {createAnimalNavigator} from '../../core/animal-navigation.js';
// Duck Pond adapter: the route grid is shared, while water rules remain local.
export function createPondNavigator(THREE,{water,surfacePlacement,actors,arenaContains,nonBlocking}){
  return createAnimalNavigator(THREE,{boundary:water.boundary,contains:water.contains,
    heightAt:()=>water.height,collision:surfacePlacement.collision,actors,arenaContains,nonBlocking});
}
