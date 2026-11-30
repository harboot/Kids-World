import { actionDuration, createAnimationPlayer } from './animation-engine.js';
import { createCharacter } from './character.js';
import { createAccessory } from './geometry-engine.js';
import { createViewer } from './viewer.js';
import { loadAiConfig } from './ai-config.js';
import { createGenerationController, requestGeneration } from './ai-client.js';
import { createAssetRegistry } from './asset-registry.js';

const status = document.querySelector('#status');
const feedback = document.querySelector('#feedback');

async function readJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url.pathname.split('/').at(-1)} (HTTP ${response.status}).`);
  return response.json();
}

async function start() {
  const [spec, walk, limits] = await Promise.all([
    readJson(new URL('./humanoid.json', import.meta.url)),
    readJson(new URL('./samples/animations/walk.json', import.meta.url)),
    readJson(new URL('./ai-limits.json', import.meta.url)),
  ]);
  const character = createCharacter(spec);
  const player = createAnimationPlayer(character, walk);
  const reset = document.querySelector('#reset');
  const form = document.querySelector('#generate-form');
  const prompt = document.querySelector('#prompt');
  const token = document.querySelector('#access-token');
  const generate = document.querySelector('#generate');
  const generationStatus = document.querySelector('#generation-status');
  const notice = document.querySelector('#config-notice');
  const empty = document.querySelector('#empty-assets');
  const list = document.querySelector('#generated-assets');
  let endpoint = '';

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

  const registry = createAssetRegistry({
    spec, limits, defaultActionId: walk.id,
    buildAccessory: asset => createAccessory(asset, character, { attach: false }),
    selectAnimation: clip => player.select(clip),
  });

  function renderAssets() {
    const { accessories, animations, activeActionId } = registry.context();
    list.replaceChildren();
    for (const [type, assets] of [['Accessory', accessories], ['Animation', animations]]) {
      for (const asset of assets) {
        const row = document.createElement('li');
        row.className = 'asset-row';
        const text = document.createElement('div');
        const name = document.createElement('strong');
        name.textContent = asset.name;
        const detail = document.createElement('small');
        const description = type === 'Accessory' ? asset.socket.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase() :
          `${Number(actionDuration(asset).toFixed(2))} s`;
        detail.textContent = `${type} · ${description}`;
        text.append(name, detail);
        row.append(text);
        if (type === 'Animation') {
          if (asset.id === activeActionId) {
            const badge = document.createElement('span');
            badge.className = 'active-asset';
            badge.textContent = 'Active';
            row.append(badge);
          } else {
            const select = document.createElement('button');
            select.type = 'button';
            select.textContent = 'Select';
            select.setAttribute('aria-label', `Select ${asset.name}`);
            select.addEventListener('click', () => {
              registry.select(asset.id);
              renderAssets();
              viewer.focus();
            });
            row.append(select);
          }
        }
        list.append(row);
      }
    }
    empty.hidden = accessories.length + animations.length !== 0;
  }

  const controller = createGenerationController({
    registry,
    request: options => requestGeneration({ url: endpoint, limits, ...options }),
    report(state, message = '') {
      const busy = state === 'Generating...' || state === 'Validating...';
      generate.disabled = !endpoint || busy;
      form.setAttribute('aria-busy', String(busy));
      generationStatus.textContent = state;
      generationStatus.hidden = !state;
      feedback.textContent = message.slice(0, 650);
      feedback.hidden = !message;
      feedback.classList.toggle('failed', state === 'Failed');
      if (state === 'Completed') {
        renderAssets();
        if (document.activeElement === document.body || document.activeElement === generate) viewer.focus();
      }
    },
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!generate.disabled) void controller.generate(prompt.value, token.value);
  });

  window.addEventListener('keydown', event => {
    if (event.code !== 'Space' || event.repeat || event.defaultPrevented ||
      event.target.closest?.('input, textarea, select, button, [contenteditable]')) return;
    event.preventDefault();
    trigger();
  });

  reset.addEventListener('click', () => {
    controller.reset();
    prompt.value = '';
    player.reset();
    viewer.reset();
    renderAssets();
    showStatus();
    viewer.focus();
  });

  reset.disabled = false;
  showStatus();
  try {
    endpoint = await loadAiConfig();
    if (endpoint) {
      prompt.maxLength = limits.promptBytes;
      prompt.disabled = generate.disabled = false;
      token.required = true;
      document.querySelector('#token-field').hidden = false;
      return;
    }
    notice.textContent = 'Generation is unavailable until the API URL is configured.';
  } catch (error) {
    notice.textContent = error.message;
  }
  notice.hidden = false;
}

start().catch(error => {
  status.textContent = 'Studio unavailable';
  feedback.textContent = error.message;
  feedback.hidden = false;
  feedback.classList.add('failed');
});
