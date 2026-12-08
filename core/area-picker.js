import { isPublicArea } from './area-registry.js';

export function renderAreaList(list, { areas, currentArea, currentScene, select }) {
  const document = list.ownerDocument;
  const groups = [];
  for (const [id, area] of Object.entries(areas)) {
    if (!isPublicArea(areas, id)) continue;
    const group = document.createElement('section');
    group.className = 'area-group';
    group.setAttribute('aria-labelledby', 'picker-area-' + id);

    const header = document.createElement('header');
    header.className = 'area-group-header';
    if (area.thumbnail) {
      const image = document.createElement('img');
      image.src = area.thumbnail;
      image.alt = '';
      image.width = 640;
      image.height = 360;
      image.decoding = 'async';
      header.append(image);
    }
    const title = document.createElement('h3');
    title.id = 'picker-area-' + id;
    title.textContent = area.title;
    header.append(title);

    const scenes = document.createElement('div');
    scenes.className = 'scene-list';
    for (let index = 0; index < area.sceneCount; index++) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'scene-card';
      card.textContent = area.scenes?.[index].title ?? `Scene ${index + 1}`;
      if (id === currentArea && index === currentScene) card.setAttribute('aria-current', 'location');
      card.addEventListener('click', () => select(id, index));
      scenes.append(card);
    }

    group.append(header, scenes);
    groups.push(group);
  }
  list.replaceChildren(...groups);
}
