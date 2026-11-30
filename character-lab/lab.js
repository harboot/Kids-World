import { createAnimationPlayer } from './animation-engine.js';
import { createCharacter } from './character.js';
import { createAccessory } from './geometry-engine.js';
import { createViewer } from './viewer.js';

const status = document.querySelector('#status');
const feedback = document.querySelector('#feedback');

const rigUrl = new URL('./humanoid.json', import.meta.url);
const animationUrls = new Map([
  ['walk', new URL('./samples/animations/walk.json', import.meta.url)],
  ['jump', new URL('./samples/animations/jump.json', import.meta.url)],
  ['one-leg-jump', new URL('./samples/animations/one-leg-jump.json', import.meta.url)],
  ['fast-run', new URL('./samples/animations/fast-run.json', import.meta.url)],
  ['wave', new URL('./samples/animations/wave.json', import.meta.url)],
]);
const accessoryUrls = new Map([
  ['cowboy-hat', new URL('./samples/accessories/cowboy-hat.json', import.meta.url)],
  ['sword', new URL('./samples/accessories/sword.json', import.meta.url)],
]);

async function readAsset(url) {
  if (!url) throw new Error('Unknown sample.');
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url.pathname.split('/').at(-1)} (HTTP ${response.status}).`);
  return response.json();
}

function showError(error) {
  feedback.textContent = error.message;
  feedback.hidden = false;
}

async function start() {
  const [spec, walk] = await Promise.all([readAsset(rigUrl), readAsset(animationUrls.get('walk'))]);
  const character = createCharacter(spec);
  const player = createAnimationPlayer(character, walk);
  const action = document.querySelector('#action');
  const accessories = document.querySelector('#accessories');
  const reset = document.querySelector('#reset');
  const buttons = [...accessories.querySelectorAll('button')];
  const attached = new Map();
  const pendingAccessories = new Map();
  let selection = 0;

  function showStatus() {
    if (status.textContent !== player.status) status.textContent = player.status;
  }
  function trigger() {
    if (player.trigger()) showStatus();
  }
  const viewer = createViewer(document.querySelector('#viewport'), character, delta => {
    player.update(delta);
    showStatus();
  }, trigger);

  for (const button of buttons) {
    button.addEventListener('click', async () => {
      const id = button.value;
      feedback.hidden = true;
      const load = {};
      pendingAccessories.set(id, load);
      button.disabled = true;
      try {
        const sample = await readAsset(accessoryUrls.get(id));
        if (pendingAccessories.get(id) !== load) return;
        attached.set(id, createAccessory(sample, character));
        button.querySelector('.asset-state').textContent = '✓';
        button.setAttribute('aria-label', sample.name + ' attached');
      } catch (error) {
        if (pendingAccessories.get(id) !== load) return;
        button.disabled = false;
        showError(error);
      } finally {
        if (pendingAccessories.get(id) === load) pendingAccessories.delete(id);
      }
    });
  }

  action.addEventListener('change', async () => {
    const token = ++selection;
    const id = action.value;
    feedback.hidden = true;
    player.select(null);
    if (!id) return;
    viewer.focus();
    try {
      const sample = id === 'walk' ? walk : await readAsset(animationUrls.get(id));
      if (token === selection) player.select(sample);
    } catch (error) {
      if (token !== selection) return;
      action.value = '';
      showError(error);
    }
  });

  window.addEventListener('keydown', event => {
    if (event.code !== 'Space' || event.repeat || event.defaultPrevented ||
      event.target.closest?.('input, textarea, select, button, [contenteditable]')) return;
    event.preventDefault();
    trigger();
  });

  reset.addEventListener('click', () => {
    selection++;
    pendingAccessories.clear();
    for (const accessory of attached.values()) accessory.dispose();
    attached.clear();
    for (const button of buttons) {
      button.disabled = false;
      button.removeAttribute('aria-label');
      button.querySelector('.asset-state').textContent = '+';
    }
    action.value = '';
    feedback.hidden = true;
    player.reset();
    viewer.reset();
    showStatus();
    viewer.focus();
  });

  action.disabled = accessories.disabled = reset.disabled = false;
  showStatus();
}

start().catch(error => {
  status.textContent = 'Studio unavailable';
  showError(error);
});
