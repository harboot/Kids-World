// Scene-local, repeatable surprises. Treatment props, water, chairs and hairstyles
// are controlled exclusively by the automatic visit loop.
import { createSceneKit } from '../../core/scene-kit.js';

export function attachBeautySalonPlay(THREE, room, furniture, reducedMotion = () => false) {
  const kit = createSceneKit(THREE, room.scene, { flatShading: true });
  const effects = [];
  const target = id => room.tapTargets.find(t => t.id === id);
  const model = id => room.stations.find(s => s.id === id).model;
  const ease = t => t * t * (3 - 2 * t);
  function effect(id, duration, apply, reset, sound = 'glint') {
    const tap = target(id);
    let elapsed = duration;
    tap.silent = true;
    tap.onTap = () => {
      if (elapsed < duration || !tap.object.visible) return;
      elapsed = 0; apply(0, reducedMotion()); room.audio?.play(sound, tap.object);
    };
    effects.push({
      update(dt) {
        if (elapsed >= duration) return;
        elapsed = Math.min(duration, elapsed + dt);
        if (elapsed === duration || !tap.object.visible) { elapsed = duration; reset(); }
        else apply(elapsed / duration, reducedMotion());
      },
      reset() { elapsed = duration; reset(); },
    });
  }
  const colors = [0xf9a7c5, 0xc6adf7, 0xfbe084, 0x9cdbc9];
  const ball = new THREE.SphereGeometry(.5, 8, 6);
  const ring = new THREE.TorusGeometry(.16, .026, 6, 16);
  const coin = new THREE.CylinderGeometry(.5,.5,1,12);
  function particles(id, name, origin, motion, { count = 8, geometry = ball, scale = [.12,.12,.12], palette = colors, sound = 'glint' } = {}) {
    const parts = Array.from({ length: count }, (_, i) => {
      const part = kit.mesh(geometry, kit.matte(palette[i % palette.length]), ...origin, ...scale, model(id));
      part.name = name + ' ' + i; part.visible = false; return part;
    });
    effect(id, 2.5, (t, still) => parts.forEach((part,i) => {
      const q = (t-i*.035)/.72;
      part.visible = q > 0 && q < 1;
      if (part.visible) motion(part,q,i,still);
    }), () => parts.forEach(part => { part.visible = false; }), sound);
  }

  // Bubbles float out of the basin, independently of the real rinse stream.
  particles('wash-chair', 'Salon shampoo bubble', [0,1,-.64], (part,q,i,still) => {
    part.position.set(Math.sin(i*2.4)*.32*q, 1.05+(still?.4:1.05*q), -.64+Math.cos(i*2.4)*.25*q);
    part.scale.setScalar(.08+.13*Math.sin(Math.PI*q));
  }, {palette:[0xb5e6fb,0xffe4f1,0xffffff],sound:'foam'});

  // The three display combs jump one after another; the separate flying service comb
  // continues working at the customer's head without interruption.
  const combs = model('comb-trolley').children.filter(part => part.name === 'Comb').map(part => ({
    part, pos:part.position.clone(), rot:part.rotation.clone(),
  }));
  effect('comb-trolley', 2.3, (t,still) => combs.forEach(({part,pos,rot},i) => {
    const q = Math.max(0,Math.min(1,(t-i*.12)/.7));
    const arc = Math.sin(Math.PI*q);
    part.position.y = pos.y + (still?.25:.56)*arc;
    part.rotation.y = rot.y + (still?0:Math.PI*2*ease(q));
  }), () => combs.forEach(({part,pos,rot}) => {part.position.copy(pos);part.rotation.copy(rot);}), 'comb');

  // Both mirrors show a miniature accessory parade: ribbon, butterfly clip and hair band.
  for (const id of ['styling-set-a','styling-set-b']) {
    const parts = ['ribbon','clip','band'].map((style,i) => {
      const part = furniture.makeAccessory(style,i);
      part.name = id+' magic '+style;
      part.position.set((i-1)*.43,1.35,-.75);
      part.visible=false; model(id).add(part); return part;
    });
    effect(id, 2.8, (t,still) => parts.forEach((part,i) => {
      const arc = Math.sin(Math.PI*t);
      part.visible = true;
      part.position.set((i-1)*(.43+.14*arc),1.35+(still?.4:.8*arc),-.75+.18*arc);
      part.rotation.y = still?0:2*Math.PI*ease(t);
      part.rotation.z = still?0:.18*Math.sin(t*Math.PI*4+i);
      part.scale.setScalar(.85+.2*arc);
    }), () => parts.forEach(part => {part.visible=false;part.rotation.set(0,0,0);part.scale.setScalar(1);}), 'accessory');
  }

  // The hood blows small coloured wind rings and ribbons beneath it, not at a customer.
  particles('dryer-stand','Salon dryer wind',[0,1.25,.4],(part,q,i,still)=>{
    part.position.set(Math.cos(i*2.4)*.22*q,1.25-(still?.25:.7*q),.4+Math.sin(i*2.4)*.22*q);
    part.rotation.set(Math.PI/2,0,still?0:Math.PI*2*q);
    part.scale.setScalar(.55+.75*q);
  },{geometry:ring,scale:[.7,.7,.7],sound:'dryer'});
  particles('reception-desk','Salon gold coin',[-.95,1.2,0],(part,q,i,still)=>{
    const a=Math.sin(Math.PI*q),angle=i*2.4;
    part.position.set(-.95+Math.cos(angle)*.4*a,1.2+(still?.3:.8*a),Math.sin(angle)*.4*a);
    part.rotation.x=still?0:4*Math.PI*q;
  },{geometry:coin,scale:[.14,.035,.14],palette:[0xffcf54],sound:'cash'});

  // Actual display bottles bob in place, with the shelf still solid.
  const bottles=model('towel-shelf').children.filter(part=>part.name==='Salon shelf bottle').map(part=>({part,pos:part.position.clone(),rot:part.rotation.clone()}));
  effect('towel-shelf',2.2,(t,still)=>bottles.forEach(({part,pos,rot},i)=>{
    const q=Math.max(0,Math.min(1,(t-i*.08)/.76)),a=Math.sin(Math.PI*q);
    part.position.set(pos.x,pos.y+.3*a,pos.z+(still?0:.38*a));
    part.rotation.y=rot.y+(still?0:2*Math.PI*ease(q));
  }),()=>bottles.forEach(({part,pos,rot})=>{part.position.copy(pos);part.rotation.copy(rot);}));

  const books=model('magazine-rack').children.filter(part=>part.name==='Salon magazine').map(part=>({part,pos:part.position.clone(),rot:part.rotation.clone()}));
  effect('magazine-rack',2.5,(t,still)=>books.forEach(({part,pos,rot},i)=>{
    const a=Math.sin(Math.PI*t);
    part.position.set(pos.x+(i-1)*.24*a,pos.y+.6*a,pos.z+.19*a);
    part.rotation.y=rot.y+(still?0:Math.PI*2*ease(t));
  }),()=>books.forEach(({part,pos,rot})=>{part.position.copy(pos);part.rotation.copy(rot);}));

  const lid=furniture.trashLid();
  effect('trash-bin',1.8,(t,still)=>{
    lid.rotation.x=still?-.7:-1.1*Math.abs(Math.sin(t*Math.PI*3))*Math.sin(Math.PI*t);
  },()=>{lid.rotation.x=0;});
  // Existing growing plant, wall art and other decorative taps are untouched.
  const update=room.update,restore=room.restoreState;
  room.update=(dt,viewer)=>{update(dt,viewer);effects.forEach(e=>e.update(dt));};
  room.restoreState=state=>{effects.forEach(e=>e.reset());restore(state);};
  return room;
}
