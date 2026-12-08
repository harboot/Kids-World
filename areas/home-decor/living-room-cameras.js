import { createRoomCameras } from '../../core/room/cctv.js';

export function createLivingRoomCameras(THREE, { scene, sceneId, startSceneRide }) {
  return createRoomCameras(THREE, { scene, sceneId, startSceneRide, cameras: [
    { mount: [-4.47, 2.93, 2.48], eye: [-4.07, 2.83, 2.40], target: [0.58, 0.47, -0.74], side: true },
    { mount: [4.10, 2.93, -2.97], eye: [3.96, 2.84, -2.56], target: [-0.78, 0.48, 0.70], side: false },
  ] });
}
