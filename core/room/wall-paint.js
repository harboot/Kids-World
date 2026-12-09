export const roomWallPalette = Object.freeze([0xf1e1c9, 0xaabfa7, 0xe5bdc6, 0xb9cedd, 0xcdc4e0]);

export function createWallPaint(THREE, palette, initial = 0) {
  const paint = new THREE.MeshStandardMaterial({ flatShading: true, color: palette[initial] });
  let index = initial;
  function setColor(next) {
    index = Number.isInteger(next) && next >= 0 && next < palette.length ? next : initial;
    paint.color.setHex(palette[index]);
  }
  return {
    paint,
    get index() { return index; },
    setColor,
    cycle() { setColor((index + 1) % palette.length); },
  };
}
