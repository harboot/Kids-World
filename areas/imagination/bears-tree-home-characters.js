import { addGroup } from '../../core/geometry.js';
import { createRabbitModel } from '../../core/objects/rabbits.js';

// Original characters for Bear's Tree Home: Bruno the Bear, Mimi the Bunny and the garden bees.
export function createBrunoModel(THREE, { parent, kit }) {
  const { mesh, matte, round } = kit;
  const fur = matte(0x9a6a43), light = matte(0xe9cfa4), dark = matte(0x3a2a22), scarf = matte(0xd9483b), pink = matte(0xd89a8e);
  const root = addGroup(THREE, parent, 'Bruno the Bear');
  const body = addGroup(THREE, root, 'Bruno body', 0, .66, 0);
  mesh(round, fur, 0, .34, 0, .5, .56, .42, body);
  mesh(round, light, 0, .3, .24, .34, .4, .2, body);
  mesh(round, fur, 0, .02, -.3, .17, .17, .17, body);
  const neck = mesh(new THREE.CylinderGeometry(1, 1, 1, 14), scarf, 0, .78, .02, .33, .1, .3, body);
  mesh(round, scarf, .2, .66, .26, .08, .2, .06, body).rotation.z = .35;
  const head = addGroup(THREE, body, 'Bruno head', 0, 1.12, .04);
  mesh(round, fur, 0, 0, 0, .4, .36, .37, head);
  mesh(round, light, 0, -.1, .3, .2, .15, .16, head);
  mesh(round, dark, 0, -.02, .43, .07, .05, .05, head);
  for (const s of [-1, 1]) {
    mesh(round, dark, s * .15, .09, .33, .045, .055, .035, head);
    mesh(round, fur, s * .3, .32, -.02, .14, .14, .09, head);
    mesh(round, pink, s * .3, .32, .03, .08, .08, .05, head);
  }
  const arms = [-1, 1].map(s => {
    const arm = addGroup(THREE, body, 'Bruno arm', s * .55, .62, 0);
    mesh(round, fur, 0, -.28, 0, .15, .34, .16, arm);
    mesh(round, light, 0, -.6, .02, .14, .13, .14, arm);
    return arm;
  });
  const legs = [-1, 1].map(s => {
    const leg = addGroup(THREE, root, 'Bruno leg', s * .22, .66, 0);
    mesh(round, fur, 0, -.28, 0, .19, .34, .21, leg);
    mesh(round, dark, 0, -.6, .1, .2, .1, .27, leg);
    return leg;
  });
  root.scale.setScalar(1.05);
  return { root, body, head, arms, legs };
}

export function createMimiModel(THREE, { parent, kit }) {
  const { mesh, matte, facet, round } = kit;
  const model = createRabbitModel(THREE, { parent, mesh, facet, rounded: round, matte, name: 'Mimi the Bunny', scale: 1.5, color: 0xf3cdd6 });
  const bow = addGroup(THREE, model.ears[1], 'Mimi bow', .06, .3, .05);
  for (const s of [-1, 1]) mesh(round, matte(0xffd24a), s * .05, 0, 0, .06, .045, .04, bow);
  mesh(round, matte(0xe0662b), 0, 0, 0, .03, .03, .03, bow);
  return model;
}

export function createBeeModel(THREE, { parent, kit }) {
  const { mesh, matte, round } = kit;
  const root = addGroup(THREE, parent, 'Garden bee');
  mesh(round, matte(0xf0b92b), 0, 0, 0, .1, .08, .14, root);
  mesh(round, matte(0x3b2a1c), 0, 0, -.03, .102, .082, .035, root);
  mesh(round, matte(0x3b2a1c), 0, 0, .12, .06, .06, .05, root);
  const wings = [-1, 1].map(s => mesh(round, matte(0xfff4d9), s * .1, .07, 0, .1, .02, .07, root));
  return { root, wings };
}
