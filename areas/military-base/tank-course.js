import { tankTestCheckpoints } from './layout.js';
import { createMissionCheckpoint } from '../../core/mission-checkpoint.js';
export function buildTankCourse({THREE,scene}){
 const radius=2.7;
 const marker=createMissionCheckpoint(THREE,scene,{name:'Tank driving checkpoint',radius});
 function show(i,riding=false){
   const point=tankTestCheckpoints[i];
   if(point&&riding)marker.show({x:point.x,y:.03,z:point.z});else marker.clear();
 }
 return {points:tankTestCheckpoints,radius,show};
}
