import { actionDuration, createAnimationPlayer } from './animation-engine.js';
import { createCharacter, defaultCharacter, characterId } from './character.js';
import { createAccessory } from './geometry-engine.js';
import { createViewer } from './viewer.js';
import { loadAiConfig, loadAccessToken, persistAccessToken, validAccessToken } from './ai-config.js';
import { createGenerationController, requestGeneration } from './ai-client.js';
import { createAssetRegistry } from './asset-registry.js';
import { createSharedPreview, bindSharedPreview } from './shared-preview.js';

const status = document.querySelector('#status');
const feedback = document.querySelector('#feedback');
const svgNamespace = 'http://www.w3.org/2000/svg';
const assetIcons = {
  Export: 'M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4',
  Delete: 'M4 6h16M9 6V4h6v2M6 6l1 14h10l1-14M10 10v6m4-6v6',
};

function assetButton(label, name, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', `${label} ${name}`);
  button.addEventListener('click', onClick);
  const iconPath = assetIcons[label];
  if (!iconPath) {
    button.textContent = label;
    return button;
  }
  button.className = 'asset-icon';
  button.title = `${label} ${name}`;
  const svg = document.createElementNS(svgNamespace, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svgNamespace, 'path');
  path.setAttribute('d', iconPath);
  svg.append(path);
  button.append(svg);
  return button;
}

function downloadAsset({ filename, json }) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    // Give the browser time to start the download before releasing the URL.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

async function readJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url.pathname.split('/').at(-1)} (HTTP ${response.status}).`);
  return response.json();
}

async function start() {
  const [walk, limits] = await Promise.all([
    readJson(new URL('./samples/animations/walk.json', import.meta.url)),
    readJson(new URL('./ai-limits.json', import.meta.url)),
  ]);
  let character = createCharacter();
  let player = createAnimationPlayer(character, walk);
  const reset = document.querySelector('#reset');
  const form = document.querySelector('#generate-form');
  const prompt = document.querySelector('#prompt');
  const token = document.querySelector('#access-token');
  const settings = document.querySelector('#settings');
  const settingsDialog = document.querySelector('#settings-dialog');
  const settingsFeedback = document.querySelector('#settings-feedback');
  let accessToken = '';
  let persistenceWarning = '';

  function showSettingsFeedback(message = '') {
    settingsFeedback.textContent = message;
    settingsFeedback.hidden = !message;
  }

  function openSettings() {
    if (settingsDialog.open) return;
    token.value = accessToken;
    showSettingsFeedback(persistenceWarning);
    settingsDialog.showModal();
    token.focus();
  }

  settings.addEventListener('click', openSettings);
  settingsDialog.addEventListener('close', () => { token.value = ''; });
  document.querySelector('#cancel-settings').addEventListener('click', () => settingsDialog.close());
  document.querySelector('#settings-form').addEventListener('submit', event => {
    event.preventDefault();
    const value = token.value.trim();
    if (!validAccessToken(value)) {
      showSettingsFeedback('Enter an access token of 24–256 printable, non-space characters.');
      return;
    }
    accessToken = value;
    if (!persistAccessToken(value)) {
      persistenceWarning = 'Browser storage is unavailable. The token will be used for this page only; any previously saved token may remain.';
      showSettingsFeedback(persistenceWarning);
      return;
    }
    persistenceWarning = '';
    settingsDialog.close();
  });
  document.querySelector('#clear-token').addEventListener('click', () => {
    accessToken = '';
    token.value = '';
    if (!persistAccessToken('')) {
      persistenceWarning = 'Token cleared for this page, but the stored copy could not be removed. Clear this site’s browser data.';
      showSettingsFeedback(persistenceWarning);
      return;
    }
    persistenceWarning = '';
    settingsDialog.close();
  });
  const generate = document.querySelector('#generate');
  const generationStatus = document.querySelector('#generation-status');
  const notice = document.querySelector('#config-notice');
  const empty = document.querySelector('#empty-assets');
  const list = document.querySelector('#generated-assets');
  let endpoint = '';

  let sharedPreview = null;
  const aiMode=document.querySelector('#ai-mode'),sharedMode=document.querySelector('#shared-mode');
  const previewPanel=document.querySelector('#shared-preview');
  const aiPanels=[form.closest('section'),list.closest('section')];
  const hint=document.querySelector('#playback-hint');
  const originalHint=hint.innerHTML;
  function showStatus() {
    const label=sharedPreview?.status??player.status;
    if(status.textContent!==label)status.textContent=label;
    previewControls.sync();
  }
  const previewControls=bindSharedPreview(previewPanel,()=>sharedPreview,showStatus);
  function setMode(shared) {
    if(shared===Boolean(sharedPreview))return;
    if(shared){
      sharedPreview=createSharedPreview(character);
      previewControls.reset();
    }else{
      sharedPreview.dispose();
      sharedPreview=null;
      player.update(0);
    }
    aiMode.setAttribute('aria-pressed',String(!shared));
    sharedMode.setAttribute('aria-pressed',String(shared));
    previewPanel.hidden=!shared;
    for(const panel of aiPanels)panel.hidden=shared;
    if(shared)hint.textContent='Click character or press SPACE to replay the selected shared motion.';
    else hint.innerHTML=originalHint;
    showStatus();
  }
  aiMode.addEventListener('click',()=>setMode(false));
  sharedMode.addEventListener('click',()=>setMode(true));
  aiMode.disabled=sharedMode.disabled=false;
  function trigger() {
    if(sharedPreview)previewControls.trigger();
    else if(player.trigger())showStatus();
  }
  const viewer = createViewer(document.querySelector('#viewport'), character, delta => {
    if(sharedPreview)sharedPreview.update(delta);
    else player.update(delta);
    showStatus();
  }, trigger);

  const registry = createAssetRegistry({
    spec: character.spec, limits, defaultActionId: walk.id,
    buildAccessory: asset => createAccessory(asset, character, { attach: false }),
    selectAnimation: clip => player.select(clip),
    stopAnimation: id => player.stop(id),
    stageCharacter(config) {
      const next=createCharacter(undefined,config);
      let nextPlayer;
      try { nextPlayer=createAnimationPlayer(next,walk); }
      catch(error) { next.dispose(); throw error; }
      return {
        buildAccessory: asset=>createAccessory(asset,next,{attach:false}),
        selectAnimation: clip=>nextPlayer.select(clip),
        dispose:()=>next.dispose(),
        commit() {
          // A generated body replacement or global Reset must release the
          // preview controller before disposing the old character.
          setMode(false);
          const previous=character;
          viewer.setCharacter(next);
          character=next;
          player=nextPlayer;
          previous.dispose();
          showStatus();
        },
      };
    },
  });

  function renderAssets() {
    const { accessories, animations, activeActionId, character: appearance } = registry.context();
    const transformed = JSON.stringify(appearance) !== JSON.stringify(defaultCharacter());
    const bodyAssets = transformed ? [{id:characterId,name:'Character appearance'}] : [];
    list.replaceChildren();
    for (const [type, assets] of [['Character', bodyAssets], ['Accessory', accessories], ['Animation', animations]]) {
      for (const asset of assets) {
        const row = document.createElement('li');
        row.className = 'asset-row';
        const text = document.createElement('div');
        const name = document.createElement('strong');
        name.textContent = asset.name;
        const detail = document.createElement('small');
        const description = type === 'Character' ? 'Body / appearance' : type === 'Accessory' ? asset.socket.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase() :
          `${Number(actionDuration(asset).toFixed(2))}\u00a0s`;
        detail.textContent = `${type} · ${description}`;
        text.append(name, detail);
        const controls = document.createElement('div');
        controls.className = 'asset-controls';
        if (type === 'Animation') {
          const active = asset.id === activeActionId;
          const select = assetButton('Select', asset.name, () => {
            if (active) return;
            registry.select(asset.id);
            renderAssets();
            viewer.focus();
          });
          select.setAttribute('aria-pressed', String(active));
          if (active) select.textContent = 'Active';
          controls.append(select);
        }
        controls.append(
          assetButton('Export', asset.name, () => {
            const file = registry.export(asset.id);
            if (file) downloadAsset(file);
          }),
          assetButton('Delete', asset.name, () => {
            if (!registry.delete(asset.id)) return;
            renderAssets();
            viewer.focus();
          }),
        );
        row.append(text, controls);
        list.append(row);
      }
    }
    empty.hidden = transformed || accessories.length + animations.length !== 0;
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
    if (generate.disabled) return;
    if (!accessToken) {
      openSettings();
      return;
    }
    void controller.generate(prompt.value, accessToken);
  });

  window.addEventListener('keydown', event => {
    if (settingsDialog.open || event.code !== 'Space' || event.repeat || event.defaultPrevented ||
      event.target.closest?.('input, textarea, select, button, [contenteditable]')) return;
    event.preventDefault();
    trigger();
  });

  reset.addEventListener('click', () => {
    setMode(false);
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
      accessToken = loadAccessToken();
      settings.disabled = false;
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
