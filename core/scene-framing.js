// Preserve a landscape composition's reference horizontal field of view on wider screens.
// Narrower displays retain the reference vertical FOV; no CSS canvas stretching.
export function sceneVerticalFov(aspect,{referenceAspect=16/9,verticalFov=62,minVerticalFov=48,fitNarrow=false}={}) {
  if (!Number.isFinite(aspect)||aspect<=0) return verticalFov;
  const radians=verticalFov*Math.PI/180;
  const fit=2*Math.atan(Math.tan(radians/2)*referenceAspect/(fitNarrow?aspect:Math.max(referenceAspect,aspect)))*180/Math.PI;
  return Math.max(minVerticalFov,fit);
}
