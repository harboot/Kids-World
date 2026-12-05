import { areaMetadata } from './area-catalog.js';
import { createGame } from './core/game.js';

function publicArea(metadata, folder, loadModule) {
  return { ...metadata, show: true, slug: folder, thumbnail: new URL(`./areas/${folder}/${folder}.jpg`, import.meta.url).href, loadModule };
}

const loadThree = () => import('./vendor/three.module.min.js');

export const areas = {
  garden: publicArea(areaMetadata['garden'], 'flower-garden', () => import('./areas/flower-garden/index.js')),

};

export function startGame(game) {
  return createGame({
    game,
    loadThree,
    areas,
    defaultArea: 'garden',
  });
}

export async function exportArea(id, sceneIndex) {
  const { downloadAreaScene } = await import('./core/scene-exporter.js');
  return downloadAreaScene(id, { areas, loadThree, document, sceneIndex });
}

export async function startBenchmark(game, url) {
  const { mountBenchmark } = await import('./core/benchmark/page.js');
  return mountBenchmark({
    game, url, areas, loadThree,
    async loadScenarios(area, scene) {
      if (area === 'garden' && scene === 'rabbit-hill') {
        const { rabbitHillScenarios } = await import('./areas/flower-garden/benchmark.js');
        return rabbitHillScenarios;
      }
    },
  });
}
