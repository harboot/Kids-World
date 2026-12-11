import { isPublicArea } from './area-registry.js';

// The release generator includes scene thumbnails declared in area metadata.
const pickerModuleURL = import.meta.url;

export function renderAreaList(list, { areas, currentArea, currentScene, select }) {
  const document = list.ownerDocument;
  const entries = Object.entries(areas).filter(([id]) => isPublicArea(areas, id));
  const sidebar = document.createElement('div');
  sidebar.className = 'area-sidebar';
  sidebar.setAttribute('role', 'group');
  sidebar.setAttribute('aria-label', 'Areas');

  const gallery = document.createElement('section');
  gallery.className = 'scene-gallery';
  gallery.setAttribute('aria-labelledby', 'picker-area-title');
  const title = document.createElement('h3');
  title.id = 'picker-area-title';
  const scenes = document.createElement('div');
  scenes.className = 'scene-list';
  gallery.append(title, scenes);

  const buttons = new Map();
  function showArea(id, area) {
    for (const [key, button] of buttons) button.setAttribute('aria-pressed', String(key === id));
    title.textContent = area.title;
    const cards = [];
    for (let index = 0; index < area.sceneCount; index++) {
      const scene = area.scenes?.[index];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'scene-card';
      if (scene?.thumbnail) {
        const image = document.createElement('img');
        image.src = new URL('../' + scene.thumbnail, pickerModuleURL).href;
        image.alt = '';
        image.width = 480;
        image.height = 270;
        image.decoding = 'async';
        image.loading = 'lazy';
        card.append(image);
      }
      const label = document.createElement('span');
      label.textContent = scene?.title ?? `Scene ${index + 1}`;
      card.append(label);
      if (id === currentArea && index === currentScene) card.setAttribute('aria-current', 'location');
      card.addEventListener('click', () => select(id, index));
      cards.push(card);
    }
    scenes.replaceChildren(...cards);
    gallery.scrollTop = 0;
  }

  for (const [id, area] of entries) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'area-button';
    button.textContent = area.title;
    button.addEventListener('click', () => showArea(id, area));
    buttons.set(id, button);
    sidebar.append(button);
  }
  const initial = entries.find(([id]) => id === currentArea) ?? entries[0];
  if (initial) showArea(...initial);
  list.replaceChildren(sidebar, gallery);
  return buttons.get(initial?.[0]);
}
