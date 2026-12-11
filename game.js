import { areaMetadata } from './area-catalog.js';
import { createGame } from './core/game.js';

function publicArea(metadata, folder, loadModule) {
  return { ...metadata, show: true, slug: folder, thumbnail: new URL(`./areas/${folder}/${folder}.jpg`, import.meta.url).href, loadModule };
}

const loadThree = () => import('./vendor/three.module.min.js');

export const areas = {
  'flower-garden': publicArea(areaMetadata['flower-garden'], 'flower-garden', () => import('./areas/flower-garden/index.js')),
  'home-decor': publicArea(areaMetadata['home-decor'], 'home-decor', () => import('./areas/home-decor/index.js')),
  'wardrobe-concert': publicArea(areaMetadata['wardrobe-concert'], 'wardrobe-concert', () => import('./areas/wardrobe-concert/index.js')),
  'little-town': publicArea(areaMetadata['little-town'], 'little-town', () => import('./areas/little-town/index.js')),
  'imagination': publicArea(areaMetadata['imagination'], 'imagination', () => import('./areas/imagination/index.js')),
};

export function startGame(game) {
  return createGame({
    game,
    loadThree,
    areas,
    defaultArea: 'flower-garden',
    areaAliases: { garden: 'flower-garden' },
  });
}

export async function exportArea(id, sceneIndex) {
  const { downloadAreaScene } = await import('./core/scene-exporter.js');
  return downloadAreaScene(id, { areas, loadThree, document, sceneIndex });
}

export async function startBenchmark(game, url) {
  const { mountBenchmark } = await import('./core/benchmark/page.js');
  if (url.searchParams.get('area') === 'garden') {
    url = new URL(url); url.searchParams.set('area', 'flower-garden');
    history.replaceState(null, '', url);
  }
  return mountBenchmark({
    game, url, areas, loadThree,
    async loadScenarios(area, scene) {
      if (area === 'flower-garden' && scene === 'rabbit-hill') {
        const { rabbitHillScenarios } = await import('./areas/flower-garden/benchmark.js');
        return rabbitHillScenarios;
      }
    },
  });
}
