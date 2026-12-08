export function addBedroomMotionToys(THREE, { item, box, disc, part, reducedMotion = () => false }) {
  const rounded = new THREE.IcosahedronGeometry(1, 1);
  const cone = new THREE.ConeGeometry(0.5, 1, 12);
  const navy = 0x465a72;
  const cream = 0xffefcf;
  const orange = 0xe8a354;
  const teal = 0x72b7ab;
  let penguin, rocket, exhaust;
  let wobbleTime = 0, launchTime = 0;
  const wobbleDuration = 1.6;
  const launchDuration = 1.85;

  item('wobble-penguin', 'Wobble Penguin', [-4.07, -2.26], [0.31, 0.31], root => {
    penguin = new THREE.Group();
    penguin.name = 'Wobble penguin body';
    root.add(penguin);
    const round = (color, size, position) => part(penguin, rounded, color, size, position);
    round(navy, [0.24, 0.265, 0.21], [0, 0.266, 0]);
    round(navy, [0.177, 0.17, 0.158], [0, 0.557, 0.015]);
    round(cream, [0.163, 0.206, 0.079], [0, 0.29, 0.167]);
    for (const sign of [-1, 1]) {
      round(navy, [0.063, 0.17, 0.092], [sign * 0.208, 0.28, -0.013]).rotation.z = sign * 0.25;
      round(cream, [0.028, 0.036, 0.021], [sign * 0.072, 0.588, 0.149]);
      round(navy, [0.012, 0.018, 0.009], [sign * 0.072, 0.588, 0.168]);
      round(orange, [0.08, 0.033, 0.078], [sign * 0.093, 0.032, 0.112]);
    }
    round(orange, [0.065, 0.031, 0.061], [0, 0.532, 0.16]);
  });

  item('space-rocket', 'Toy Space Rocket', [2.32, -2.78], [0.33, 0.33], root => {
    disc(root, 0xa296b2, [0.64, 0.069, 0.64], [0, 0.035, 0]);
    disc(root, cream, [0.46, 0.026, 0.46], [0, 0.078, 0]);
    rocket = new THREE.Group();
    rocket.name = 'Toy rocket body';
    root.add(rocket);
    disc(rocket, cream, [0.26, 0.48, 0.26], [0, 0.37, 0]);
    part(rocket, cone, orange, [0.26, 0.24, 0.26], [0, 0.729, 0]);
    const window = disc(rocket, navy, [0.113, 0.028, 0.113], [0, 0.46, 0.125]);
    window.rotation.x = Math.PI / 2;
    disc(rocket, teal, [0.27, 0.09, 0.27], [0, 0.205, 0]);
    for (const sign of [-1, 1]) {
      box(rocket, teal, [0.062, 0.19, 0.128], [sign * 0.123, 0.21, 0]).rotation.z = sign * -0.32;
    }
    exhaust = part(rocket, cone, orange, [0.11, 0.23, 0.11], [0, 0.025, 0]);
    exhaust.rotation.z = Math.PI;
    exhaust.visible = false;
  });

  return {
    actions: {
      'wobble-penguin': () => {
        wobbleTime = wobbleDuration;
        if (reducedMotion()) penguin.rotation.z = 0.17;
      },
      'space-rocket': () => {
        launchTime = launchDuration;
        if (reducedMotion()) rocket.position.y = 0.75;
        exhaust.visible = true;
      },
    },
    update(dt) {
      if (wobbleTime > 0) {
        wobbleTime = Math.max(0, wobbleTime - dt);
        if (wobbleTime === 0) penguin.rotation.z = 0;
        else if (!reducedMotion()) {
          penguin.rotation.z = Math.sin((wobbleDuration - wobbleTime) * 16) * 0.31 * wobbleTime / wobbleDuration;
        }
      }
      if (launchTime > 0) {
        launchTime = Math.max(0, launchTime - dt);
        if (launchTime === 0) {
          rocket.position.y = 0;
          exhaust.visible = false;
        } else if (!reducedMotion()) {
          const progress = 1 - launchTime / launchDuration;
          rocket.position.y = Math.sin(progress * Math.PI) * 1.1;
          exhaust.visible = progress < 0.65 && rocket.position.y > 0.13;
        }
      }
    },
  };
}
