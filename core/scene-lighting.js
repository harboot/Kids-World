// Standard outdoor/indoor sky, fog and light rig for an independent scene.
// Pass the values that make each scene distinct; everything else uses the shared defaults.
// Returns the created lights so scenes can animate them (for example a day-to-night shift).
export function setupSceneLighting(THREE, scene, {
  sky,
  fog,
  fogColor = sky,
  hemisphere: [skyLight, groundLight, hemisphereIntensity = 2.2],
  sun: { color, intensity = 2.1, position } = {},
}) {
  if (!Number.isFinite(sky) || !Array.isArray(fog) || fog.length !== 2 || !Array.isArray(position) || position.length !== 3)
    throw new TypeError('Invalid scene lighting');
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(fogColor, fog[0], fog[1]);
  const hemisphere = new THREE.HemisphereLight(skyLight, groundLight, hemisphereIntensity);
  scene.add(hemisphere);
  const sunlight = new THREE.DirectionalLight(color, intensity);
  sunlight.position.set(...position);
  scene.add(sunlight);
  return { hemisphere, sun: sunlight };
}
