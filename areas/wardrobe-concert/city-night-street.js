import { createSceneKit } from '../../core/scene-kit.js';
import { createCityBillboardSystem } from './city-night-billboards.js';
import { setupSceneLighting } from '../../core/scene-lighting.js';

// +Z faces the fixed audience camera. The road is a pedestrian plaza; leave its
// central rectangle clear for the outdoor performance and crowd in later phases.
export const cityStreetLayout = Object.freeze({
  roadHalfWidth: 5.6, sidewalkWidth: 2, front: 14, back: -36,
  performance: Object.freeze({ minX: -3.8, maxX: 3.8, minZ: -2.4, maxZ: 2.2 }),
});

const shops = [
  { name: 'Fashion', body: 0x514777, sign: 0xef78bf, glass: 0xf9c4dd, floors: 4, motif: 'dress' },
  { name: 'Cafe', body: 0x725064, sign: 0xffbd76, glass: 0xffe1ac, floors: 5, motif: 'cup' },
  { name: 'Toy Shop', body: 0x355d82, sign: 0x6ce4f0, glass: 0xb1e6ff, floors: 3, motif: 'star' },
  { name: 'Music Store', body: 0x494768, sign: 0xae96ff, glass: 0xcdceff, floors: 6, motif: 'note' },
  { name: 'Ice Cream', body: 0x665963, sign: 0xff91a5, glass: 0xffddd4, floors: 4, motif: 'cone' },
  { name: 'Book Shop', body: 0x3d6571, sign: 0x89e0bc, glass: 0xe0f6b6, floors: 5, motif: 'book' },
];

// A static batch per block keeps repeated windows, paving and trim inexpensive
// and still allows native frustum culling between buildings.
function makeBatch(THREE, root, geometry, solid, glowing) {
  const parts = [[], []];
  function box(color, x, y, z, sx, sy, sz, yaw = 0, glow = false, tag = null) {
    parts[glow ? 1 : 0].push({ color, x, y, z, sx, sy, sz, yaw, tag });
  }
  function finish() {
    const dummy = new THREE.Object3D(), color = new THREE.Color();
    let luminous;
    parts.forEach((list, kind) => {
      if (!list.length) return;
      const mesh = new THREE.InstancedMesh(geometry, kind ? glowing : solid, list.length);
      mesh.name = kind ? 'Illuminated details' : 'Static architecture';
      list.forEach((p, i) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.y = p.yaw;
        dummy.scale.set(p.sx, p.sy, p.sz);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, color.setHex(p.color));
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      root.add(mesh);
      if(kind)luminous=mesh;
    });
    return {mesh:luminous,indices:parts[1].flatMap((p,i)=>p.tag==='shop-window'?[i]:[])};
  }
  return { box, finish };
}

export function createCityNightStreet({ THREE, scene }) {
  const { roadHalfWidth: half, sidewalkWidth: walk, front, back } = cityStreetLayout;
  setupSceneLighting(THREE, scene, {
    sky: 0x141a39, fog: [26, 66], fogColor: 0x232446,
    hemisphere: [0xc8d9ff, 0x725567, 1.2],
    sun: { color: 0xc6d3ff, intensity: 1.05, position: [3, 10, 6] },
  });
  const kit = createSceneKit(THREE, scene, { material: 'standard', flatShading: true });
  const root = new THREE.Group();
  root.name = 'City Night Street';
  scene.add(root);
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .86, flatShading: true });
  const light = new THREE.MeshBasicMaterial({ color: 0xffffff });
  function group(name, x = 0, y = 0, z = 0, yaw = 0) {
    const item = new THREE.Group();
    item.name = name;
    item.position.set(x, y, z);
    item.rotation.y = yaw;
    root.add(item);
    return item;
  }
  const batch = g => makeBatch(THREE, g, kit.box, white, light);
  const billboards = createCityBillboardSystem(THREE);
  const storefronts=[];
  const hitMaterial=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  const windowColors=[0xffdca5,0x9edcf2,0xf0b4de,0xc7e6af];
  const tint=new THREE.Color();
  function update(dt,still){
    for(const shop of storefronts){
      if(shop.mix>=1)continue;
      shop.mix=still?1:Math.min(1,shop.mix+dt*1.5);
      tint.copy(shop.from).lerp(shop.to,shop.mix);
      for(const index of shop.indices)shop.mesh.setColorAt(index,tint);
      shop.mesh.instanceColor.needsUpdate=true;
    }
  }
  const street = group('Pedestrian avenue');
  const paving = batch(street);
  const middle = (back + front) / 2, length = front - back;
  paving.box(0x394154, 0, -.12, middle, half * 2, .24, length);
  // Low-contrast large stone paving and narrow border strips, rather than traffic lanes.
  for (let z = back + 1; z < front; z += 2) {
    paving.box(0x32394c, 0, .006, z, half * 2 - .10, .012, .028);
    for (let x = -4.4; x <= 4.5; x += 2.2)
      paving.box(0x32394c, x + (Math.round(z) % 4 === 1 ? .45 : 0), .007, z + 1, .027, .014, 1.96);
  }
  for (const side of [-1, 1]) {
    const x = side * (half + walk / 2);
    paving.box(0x736b7c, x, .04, middle, walk, .25, length);
    paving.box(0xa199ab, side * (half + .07), .11, middle, .14, .22, length);
    for (let z = back + .5; z < front; z += 1.5)
      paving.box(0x625c70, x, .17, z, walk - .19, .012, .025);
    paving.box(0x6c7590, side * (half - .18), .013, middle, .075, .018, length - .1);
  }
  // Pedestrian crossings at either end of the concert, outside the reserved zone.
  for (const z of [5.3, -8.6]) for (let x = -4.8; x <= 4.85; x += .85)
    paving.box(0x9d9eaa, x, .023, z, .49, .015, 1.35);
  paving.finish();

  function building(shop, side, z, width, seed) {
    // Local +Z points toward the street, facade lives at z=0.
    const block = group(shop.name + ' building', side * (half + walk), .165, z, -side * Math.PI / 2);
    const b = batch(block), depth = 5.5, h = 3.35 + shop.floors * 1.52;
    const p = b.box;
    p(shop.body, 0, h / 2, -depth / 2, width, h, depth);
    p(0x37364c, 0, h + .14, -depth / 2, width + .18, .28, depth + .18);
    p(shop.body, .4, h + .65, -3.2, width * .64, .8, 2.6);
    p(0x292d48, 0, 1.46, .04, width - .22, 2.83, .18);
    const cols = Math.floor(width / 1.1);
    for (let i = 0; i < cols; i++) {
      const x = (i - (cols - 1) / 2) * (width - .6) / cols;
      const door = i === Math.floor(cols / 2);
      p(0x202c47, x, 1.24, .16, .94, 2.16, .1);
      p(door ? 0x87c1d8 : shop.glass, x, 1.25, .23, .76, 1.91, .035, 0, true, door?null:'shop-window');
      p(0x44546c, x, 1.24, .265, .045, 1.94, .035);
      if (!door) {
        p(shop.sign, x - .15, .54, .29, .27, .57, .10);
        p(0xf6e7cb, x + .18, .46, .30, .31, .38, .11);
      } else p(0xe4c583, x+.23, 1.16, .31, .045, .18, .05);
    }
    // Continuous striped canopy and large illuminated shop sign.
    p(0x282c45, 0, 2.84, .43, width + .06, .24, .85);
    for (let i = 0; i < 12; i++)
      p(i % 2 ? shop.sign : 0xffe5d0, (i-5.5)*width/12, 2.86, .83, width/12-.012, .24, .09);
    p(0x24263d, 0, 3.21, .12, width-.35, .51, .20);
    p(shop.sign, 0, 3.21, .245, width-.58, .36, .04, 0, true);
    // Stylized sign icons, no real-world advertising brands.
    const icon = (color, x, y, sx, sy) => p(color,x,y,.28,sx,sy,.026);
    for (const x of [-1.5,0,1.5]) {
      if (shop.motif === 'note') { icon(0x423c63,x,3.23,.07,.24); icon(0x423c63,x-.08,3.13,.17,.11); }
      else if (shop.motif === 'cup') { icon(0x61475d,x,3.19,.26,.20); icon(0x61475d,x+.16,3.21,.08,.11); }
      else if (shop.motif === 'book') { icon(0x345a64,x-.09,3.21,.14,.23); icon(0x345a64,x+.09,3.21,.14,.23); }
      else { icon(0xfff4e0,x,3.21,.13,.26); icon(0xfff4e0,x,3.21,.29,.12); }
    }
    // Tall vertical mullions, lit and unlit apartments, and front-facing end cap windows.
    for (let floor = 0; floor < shop.floors; floor++) {
      const y = 4.05 + floor * 1.52;
      p(0x3a3d57,0,y-.69,.055,width+.02,.13,.24);
      for (let i = 0; i < cols; i++) {
        const x = (i - (cols - 1)/2)*(width-.5)/cols;
        p(0x282c46,x,y,.075,.81,.95,.14);
        const lit = (i + floor * 3 + seed) % 5 < 3;
        p(lit ? (i%2 ? 0xffd8a2 : 0xa9ccf5) : 0x3b405d,x,y,.16,.61,.74,.04,0,lit);
      }
      // The end facing camera is visible on the approach to every block.
      const end = side * width / 2;
      for (const dz of [-1.2,-2.7,-4.2]) {
        const lit = (floor + seed) % 3 !== 0;
        p(lit ? 0xc9c9ea : 0x343c58,end+side*.035,y,dz,.07,.77,.83,0,lit);
      }
    }
    // Angle the displays toward the audience at the street corners. Mounts
    // project above the sidewalk, leaving ground-level walking space free.
    if (seed % 2 === 0 || z > -15) {
      billboards.mount(block, {x:side*width*.27,y:5.35,z:1.10,yaw:side*.62,index:billboards.screens.length});
    }
    const {mesh,indices}=b.finish();
    const hit=new THREE.Mesh(kit.box,hitMaterial);
    hit.name='Interactive shop windows';hit.position.set(0,1.25,.31);hit.scale.set(width-.3,2.05,.075);block.add(hit);
    const from=new THREE.Color(shop.glass),to=from.clone();
    const entry={object:hit,mesh,indices,from,to,mix:1,index:seed%windowColors.length,
      cycle(){from.lerp(to,entry.mix);entry.index=(entry.index+1)%windowColors.length;to.setHex(windowColors[entry.index]);entry.mix=0;}};
    storefronts.push(entry);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const seed = i + (side > 0 ? 3 : 0);
      building(shops[seed % shops.length], side, 1.4 - i*7.5 + (side > 0 ? -.55 : 0), 6.75 + (seed%3)*.18, seed);
    }
  }
  // A distant stepped city skyline behind the pedestrian avenue.
  for (let i = 0; i < 8; i++) {
    const g = group('Distant tower ' + i, (i-3.5)*4.6, 0, -38-(i%2)*3);
    const b = batch(g), h = 9+(i*7%13);
    b.box(0x333854,0,h/2,0,4.25,h,4);
    b.box(0x414564,0,h+.6,0,2.65,1.2,2.5);
    for (let y = 1.6; y < h-.7; y += 1.6) for (const x of [-1.2,0,1.2])
      if ((Math.round(y)+i+Math.round(x))%3 !== 0) b.box(0xa6a9c9,x,y,2.035,.55,.58,.04,0,true);
    b.finish();
  }

  // Sidewalk furniture is entirely outside the future stage and crowd space.
  for (const side of [-1, 1]) {
    for (const z of [3, -5.4, -14, -22.5]) {
      const g = group('Street lamp', side*(half+.35), .165, z);
      const b = batch(g);
      b.box(0x3e485f,0,1.8,0,.11,3.6,.11);
      b.box(0x434d63,0,3.62,0,.51,.10,.38);
      b.box(0xffe6ad,0,3.51,0,.41,.12,.32,0,true);
      b.box(0x51586a,0,.13,0,.24,.26,.24);
      b.finish();
    }
    for (const z of [-1.8,-10.8,-19]) {
      const g = group('Sidewalk planter', side*(half+1.05), .165, z);
      const b = batch(g);
      b.box(0x8d7790,0,.26,0,.9,.52,.9);
      b.box(0x423747,0,.53,0,.74,.04,.74);
      b.box(0x755449,0,1.08,0,.14,1.12,.14);
      b.finish();
      for (const [x,y,d,s] of [[0,1.95,0,.57],[-.3,1.67,.12,.42],[.3,1.72,-.12,.45]])
        kit.mesh(kit.round,kit.matte(d ? 0x4d856c : 0x639b80),x,y,d,s,s*.92,s,g);
    }
    const bench = group('Street bench', side*(half+1.25), .165, -6.9, -side*Math.PI/2);
    const b = batch(bench);
    for (const x of [-.65,.65]) b.box(0x374055,x,.28,0,.12,.55,.44);
    for (const z of [-.17,0,.17]) b.box(0xb08770,0,.52,z,1.7,.10,.15);
    for (const y of [.77,.94]) b.box(0xb08770,0,y,-.23,1.7,.13,.10);
    b.finish();
  }
  const sky = group('Moon and stars');
  kit.mesh(kit.round,light, -6,15,-31, .8,.8,.8,sky);
  for (let i=0;i<22;i++) {
    const x = Math.sin(i*12.9898)*19, y = 12.2+(i*7%11)*.83;
    kit.mesh(kit.facet,light,x,y,-33,.055,.055,.055,sky);
  }
  return { root, billboards, storefronts, update };
}
