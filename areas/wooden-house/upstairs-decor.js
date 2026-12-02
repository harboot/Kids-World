import { paintCanvasTexture } from '../../core/geometry.js';
import { colors, rug } from './interior.js';
import { FRONT, SIDE, UPSTAIRS } from './layout.js';

export function decorativeDoor(builder, name, x, floor, tint, parent, z = FRONT - .173) {
  const { group, part } = builder;
  const width = 1.38;
  const door = group(name, x, floor, z, parent);
  const recess = FRONT - .095 - z;
  const frameDepth = Math.max(.12, recess + .06);
  part(door, colors.walnut, 0, 1.25, frameDepth / 2 - .06, width + .21, 2.50, frameDepth);
  part(door, tint, 0, 1.18, -.065, width, 2.33, .085);
  for (const y of [.61, 1.62]) {
    part(door, colors.oak, 0, y, -.114, width - .24, .67, .026);
    part(door, tint, 0, y, -.133, width - .35, .55, .019);
  }
  part(door, colors.gold, width * .365, 1.04, -.143, .13, .12, .10, 'ball');
  return door;
}

export function furnishUpperHall(THREE, scene, builder) {
  const { group, part, solid } = builder;
  for (const [name, x, tint] of [
    ['Parents’ room', -7.05, 0x93664d],
  ]) {
    const door = decorativeDoor(builder, name + ' decorative door', x, UPSTAIRS, tint, scene);
    const map = paintCanvasTexture(THREE, globalThis.document, 256, 64, (ctx, width, height) => {
      ctx.fillStyle = '#754e38';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#fff0cf';
      ctx.font = '700 28px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, width / 2, height / 2, width - 20);
    });
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(.98, .245),
      new THREE.MeshBasicMaterial({ map, color: map ? 0xffffff : 0x754e38 }));
    plaque.name = name + ' plaque';
    plaque.rotation.y = Math.PI;
    plaque.position.set(0, 2.10, -.116);
    door.add(plaque);
  }

  buildToilet(builder,scene);
  rug(builder, -4.47, 3.59, 5.85, 1.75, colors.teal, 0xaec4b7, UPSTAIRS);
  rug(builder, 5.6, 1.19, 2.7, 1.84, colors.plum, 0xd8becb, UPSTAIRS);
  const console = group('Upstairs linen console', -2.25, UPSTAIRS, -.19, scene);
  part(console, colors.walnut, 0, .44, 0, 1.50, .82, .53);
  part(console, colors.oak, 0, .87, 0, 1.59, .11, .59);
  for (const x of [-.37, .37]) {
    part(console, colors.oak, x, .54, .276, .69, .44, .045);
    part(console, colors.gold, x, .60, .307, .17, .048, .037);
  }
  part(console, colors.teal, -.42, 1.051, .045, .31, .26, .31, 'taper');
  for (const [x, z, roll] of [[-.56, -.017, -.36], [-.38, .072, .26], [-.3, -.016, .41]]) {
    part(console, colors.leaf, x, 1.29, z, .18, .33, .16, 'facet').rotation.z = roll;
  }
  for (const [i, tint] of [colors.cream, colors.rose, colors.mint].entries()) {
    part(console, tint, .37, .95 + i * .063, -.04, .47, .063, .32).rotation.y = (i - 1) * .15;
  }
  solid(-2.25, -.19, 1.59, .59, UPSTAIRS + 1.50, UPSTAIRS);

  const bench = group('Upstairs reading bench', SIDE - .65, UPSTAIRS, 1.03, scene);
  part(bench, colors.oak, 0, .405, 0, .63, .13, 1.85);
  part(bench, colors.plum, 0, .52, 0, .60, .14, 1.76, 'ball');
  part(bench, colors.walnut, .265, .75, 0, .11, .72, 1.87);
  for (const x of [-.22, .22]) {
    for (const z of [-.78, .78]) part(bench, colors.walnut, x, .193, z, .095, .39, .095);
  }
  part(bench, colors.rose, .135, .658, -.55, .34, .32, .34, 'ball');
  solid(SIDE - .65, 1.03, .69, 1.87, UPSTAIRS + 1.12, UPSTAIRS);

  const basket = group('Upstairs wicker basket', -8.0, UPSTAIRS, 2.53);
  part(basket, 0xa88059, 0, .229, 0, .52, .46, .52, 'taper');
  for (const y of [.15, .25, .36]) {
    part(basket, 0xc39b70, 0, y, 0, .49 + y * .17, .028, .49 + y * .17, 'round');
  }
  part(basket, colors.cream, .08, .446, -.03, .32, .13, .31, 'ball');
  solid(-8.0, 2.53, .58, .56, UPSTAIRS + .65, UPSTAIRS);
}


// Former narrow passage to the right of the girl's bedroom (x 6.1–8.65).
// The entrance remains open: its leaf is folded against the east wall.
function buildToilet(builder,scene){
  const {group,part,solid}=builder;
  const room=group('Upstairs toilet',7.375,UPSTAIRS,-3,scene);
  const white=0xf0f3ed, tile=0xb4ccd1, grout=0x9eb2b4, ceramic=0xeaf2f0;
  const wallHeight=3.16;
  const obstacle=(x,z,w,d,h)=>solid(7.375+x,-3+z,w,d,UPSTAIRS+h,UPSTAIRS);
  // Tile overlay raised above the original floor, with recessed grout.
  part(room,grout,0,.010,0,2.36,.016,4.55);
  for(let ix=0;ix<5;ix++)for(let iz=0;iz<9;iz++){
    part(room,(ix+iz)%2?0xdce9e7:0xc9dddf,(ix-2)*.465,.025,(iz-4)*.50,.45,.016,.485);
  }
  // Front partition with a clear 1.40 m opening, no invisible door blocker.
  for(const [left,right] of [[-1.275,-.625],[.775,1.275]]){
    const x=(left+right)/2,w=right-left;
    part(room,tile,x,wallHeight/2,2.4,w,wallHeight,.18);
    obstacle(x,2.4,w,.18,wallHeight);
  }
  part(room,tile,.075,2.76,2.4,1.40,.80,.18);
  const frame=group('Toilet open doorway',.075,0,2.4,room);
  for(const x of [-.70,.70])part(frame,colors.walnut,x,1.19,.018,.085,2.38,.20);
  part(frame,colors.walnut,0,2.38,.018,1.48,.10,.20);
  const door=group('Toilet open door',.745,0,2.32,room);
  door.rotation.y=Math.PI/2;
  part(door,0x768ba0,.65,1.16,0,1.28,2.30,.075);
  part(door,colors.oak,.65,1.18,.047,1.05,1.95,.025);
  part(door,colors.gold,1.17,1.07,.09,.11,.11,.10,'ball');
  obstacle(.745,1.67,.10,1.30,2.30);
  // Wall tiles stop below the upper painted wall; leave room to walk.
  for(const x of [-1.165,1.165]){
    part(room,tile,x,.68,-.13,.035,1.32,4.31);
    for(let j=0;j<8;j++)part(room,grout,x+(x<0?.022:-.022),.68,-1.94+j*.53,.012,1.32,.012);
  }
  const toilet=group('Toilet WC',-.22,0,-1.67,room);
  part(toilet,ceramic,0,.20,.08,.44,.40,.54,'taper');
  part(toilet,ceramic,0,.43,.19,.59,.30,.76,'ball');
  part(toilet,0x708a96,0,.565,.22,.40,.035,.53,'ball');
  part(toilet,white,0,.59,.22,.59,.055,.72,'ball');
  part(toilet,ceramic,0,.75,-.35,.57,.62,.27);
  part(toilet,white,0,1.075,-.35,.62,.08,.31);
  part(toilet,0xa4b9bc,.18,1.13,-.32,.09,.045,.065,'round');
  obstacle(-.22,-1.60,.72,1.03,1.15);
  const sink=group('Toilet wash basin',.92,0,-.46,room);
  // Wall-facing pedestal with an actual recessed rectangular bowl, not a solid sphere.
  part(sink,ceramic,.04,.42,0,.27,.78,.32,'taper');
  part(sink,white,.04,.065,0,.38,.11,.43,'ball');
  part(sink,ceramic,-.025,.79,0,.52,.095,.61);
  part(sink,0xdce8e9,-.045,.848,0,.42,.025,.49);
  for(const side of [-1,1]){
    part(sink,white,-.04+side*.235,.92,0,.09,.17,.61).rotation.z=side*-.16;
    part(sink,white,-.04,.92,side*.275,.43,.17,.085).rotation.x=side*.16;
    part(sink,white,-.04+side*.265,1.005,0,.065,.045,.63);
    part(sink,white,-.04,1.005,side*.292,.47,.045,.065);
  }
  part(sink,0x809aa0,-.09,.864,0,.10,.018,.10,'round');
  part(sink,0x596e76,-.09,.875,0,.05,.009,.05,'round');
  part(sink,white,.245,.975,0,.085,.095,.59);
  part(sink,0x9baeb2,.205,1.08,0,.075,.20,.075,'round');
  part(sink,0x9baeb2,.095,1.17,0,.29,.065,.065);
  part(sink,0x9baeb2,-.04,1.13,0,.065,.11,.065,'round');
  part(sink,0x8a9c9e,.205,1.10,.105,.047,.045,.14);
  obstacle(.91,-.46,.59,.68,1.15);
  part(room,colors.walnut,1.155,1.61,-.46,.036,.76,.63);
  part(room,0xb8dce0,1.13,1.61,-.46,.022,.66,.53);
  part(room,0x879b9d,-1.14,1.02,-.62,.09,.055,.43);
  part(room,white,-1.09,.84,-.62,.10,.36,.36);
  part(room,0x90b4ba,-.23,.043,.38,.68,.035,.82);
}
