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

export function createInteractiveSceneManager({ applyCamera, fade, onChange = () => {}, resolveScene = scene => scene, onError = error => { throw error; } }) {
  let scenes = [];
  let index = -1;
  let current = null;
  function select(next, reason) {
    if (!scenes.length) return false;
    const selected = ((next % scenes.length) + scenes.length) % scenes.length;
    let scene;
    try { scene = resolveScene(scenes[selected], selected); }
    catch (error) { onError(error); return false; }
    if (!scene) return false;
    index = selected;
    current = scene;
    applyCamera(scene);
    onChange(scene, index, scenes.length, reason);
    return true;
  }
  return {
    get active() { return index >= 0; },
    get current() { return current; },
    get index() { return index; },
    get count() { return scenes.length; },
    select,
    mount(next, initialIndex = 0) {
      if (!Array.isArray(next) || !next.length) throw new TypeError('Expected interactive scenes');
      if (!next.every(scene => typeof scene?.build === 'function')) validateInteractiveScenes(next);
      fade.cancel();
      scenes = next.slice();
      select(initialIndex);
    },
    navigate(direction) {
      if (index < 0 || scenes.length < 2 || ![-1, 1].includes(direction) || fade.active) return false;
      return fade.start(() => select(index + direction, 'navigate'));
    },
    clear() {
      fade.cancel();
      scenes = [];
      index = -1;
      current = null;
      onChange(null, -1, 0);
    },
  };
}
