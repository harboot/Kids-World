// Area-independent fixed-camera scene navigation. No player, DOM or timers.
export function validateInteractiveScenes(scenes) {
  if (!Array.isArray(scenes) || !scenes.length) throw new TypeError('Expected interactive scenes');
  const ids = new Set();
  const vector = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
  for (const scene of scenes) {
    if (!scene || typeof scene.id !== 'string' || !scene.id.trim() || ids.has(scene.id) ||
        !vector(scene.position) || !vector(scene.target) || (scene.renderScene && !scene.renderScene.isScene) ||
        scene.position.every((v, i) => v === scene.target[i])) throw new TypeError('Invalid interactive scene');
    ids.add(scene.id);
  }
  return scenes;
}

export function createInteractiveSceneManager({ applyCamera, fade, onChange = () => {} }) {
  let scenes = [];
  let index = -1;
  function select(next) {
    if (!scenes.length) return false;
    index = ((next % scenes.length) + scenes.length) % scenes.length;
    applyCamera(scenes[index]);
    onChange(scenes[index], index, scenes.length);
    return true;
  }
  return {
    get active() { return index >= 0; },
    get current() { return scenes[index] ?? null; },
    get index() { return index; },
    get count() { return scenes.length; },
    mount(next) {
      validateInteractiveScenes(next);
      fade.cancel();
      scenes = next.slice();
      select(0);
    },
    navigate(direction) {
      if (index < 0 || scenes.length < 2 || ![-1, 1].includes(direction) || fade.active) return false;
      return fade.start(() => select(index + direction));
    },
    clear() {
      fade.cancel();
      scenes = [];
      index = -1;
      onChange(null, -1, 0);
    },
  };
}
