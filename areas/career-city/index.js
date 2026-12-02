import { createCollisionGrid } from '../../core/collision-grid.js';
import { paintCanvasTexture, rectangleBounds, SURFACE_GAP } from '../../core/geometry.js';
import { PLAYER_RADIUS } from '../../core/movement.js';
import { createCityBatches } from './batches.js';
import { addInfill, addSite } from './buildings.js';
import { avenues, blocks, sites } from './layout.js';
import { metadata } from './metadata.js';
import { addPark } from './park.js';
import { addBlockBase, addCityLimits, addStreets } from './streets.js';

export default {
  ...metadata,
  load({ THREE, scene }) {
    const sky = 0xa5daea;
    scene.background = new THREE.Color(sky);
    scene.fog = new THREE.Fog(sky, 56, 113);
    scene.add(new THREE.HemisphereLight(0xfff6d7, 0x9db5aa, 2.0));
    const sun = new THREE.DirectionalLight(0xffefd2, 2.05);
    sun.position.set(-32, 58, 39);
    scene.add(sun);

    const { part, finish } = createCityBatches(THREE, scene);
    const obstacles = [];
    const boardGeometry = new THREE.PlaneGeometry();
    const city = { part, board, sign, collide };

    function collide(x, z, width, depth, height, touches) {
      obstacles.push({
        ...rectangleBounds(x, z, width, depth),
        height,
        staticCollision: true,
        ...(touches && { touches: (px, pz) => touches(px, pz, PLAYER_RADIUS) }),
      });
    }

    function board(x, y, z, width, height, canvasWidth, canvasHeight, paint) {
      const map = paintCanvasTexture(THREE, globalThis.document, canvasWidth, canvasHeight, paint);
      if (!map) return;
      const mesh = new THREE.Mesh(boardGeometry, new THREE.MeshBasicMaterial({ map }));
      mesh.position.set(x, y, z);
      mesh.scale.set(width, height, 1);
      scene.add(mesh);
    }

    function sign(label, color, x, y, z, width, height, canvasWidth = 768, canvasHeight = 120) {
      board(x, y, z, width, height, canvasWidth, canvasHeight, (ink, w, h) => {
        ink.fillStyle = '#' + color.toString(16).padStart(6, '0');
        ink.fillRect(0, 0, w, h);
        ink.fillStyle = '#fff4db';
        ink.textAlign = 'center';
        ink.textBaseline = 'middle';
        ink.font = '900 ' + Math.round(h * 0.7) + 'px sans-serif';
        ink.lineJoin = 'round';
        ink.lineWidth = h * 0.04;
        ink.strokeStyle = '#243746';
        ink.strokeText(label.toUpperCase(), w / 2, h * 0.52, w * 0.95);
        ink.fillText(label.toUpperCase(), w / 2, h * 0.52, w * 0.95);
      });
    }

    part('plane', 0x8fba78, 0, -SURFACE_GAP.trim, 0, 380, 380, 1);
    addStreets(city);
    for (const [row, line] of blocks.entries()) {
      const z = (avenues[row] + avenues[row + 1]) / 2;
      for (const [column, kind] of line.entries()) {
        const x = (avenues[column] + avenues[column + 1]) / 2;
        addBlockBase(city, x, z, row, column);
        if (kind === 'park') addPark(city, x, z);
        else if (Object.hasOwn(sites, kind)) addSite(city, sites[kind], x, z);
        else addInfill(city, kind, x, z, row * 3 + column);
      }
    }
    addCityLimits(city, metadata.width / 2 - 2);
    finish();

    return {
      obstacles,
      collisionGrid: createCollisionGrid(obstacles, { cellSize: 8, radius: PLAYER_RADIUS }),
      interactions: [],
      missionStatus: { missions: [] },
    };
  },
};
