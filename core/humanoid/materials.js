function tint(color, reference, shade) {
  const base = parseInt(color.slice(1),16);
  let result = 0;
  for (const shift of [16,8,0]) {
    const channel = ((base >> shift)&255) + ((shade >> shift)&255) - ((reference >> shift)&255);
    result |= Math.max(0,Math.min(255,channel)) << shift;
  }
  return result;
}

export function characterPalette({ skin, face, hair, clothing: { top, bottom, footwear } }) {
  const { color, highlight, shadow } = skin;
  return {
    skin: color, warm: highlight ?? tint(color,0xb87852,0xcc8c65),
    innerEar: shadow ?? tint(color,0xb87852,0x975137), hair: hair.color,
    hairLight: tint(hair.color,0x2b2429,0x473238), brow: face.eyebrowColor ?? hair.color,
    facialHair: face.facialHairColor ?? hair.color, iris: face.eyeColor, eyes: 0xfff1d6,
    mouth: tint(color,0xb87852,0x773b34), cream: 0xffe5b7, gold: 0xffce70, shirt: 0xe9b55b,
    rust: top.color, rustLight: tint(top.color,0xc25135,0xdb6b48),
    darkRust: top.trimColor ?? tint(top.color,0xc25135,0x913e31),
    pants: bottom.color, seam: bottom.trimColor ?? tint(bottom.color,0x334e5b,0x4c6570),
    boot: footwear.color, sole: footwear.trimColor ?? (footwear.style === 'shoes' ? 0x948367 : 0x292730),
  };
}
