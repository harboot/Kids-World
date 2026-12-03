const hex = /^#[0-9a-f]{6}$/i;
const id = /^[a-z][a-zA-Z0-9-]{0,47}$/;
const color = value => typeof value === 'string' && hex.test(value);
const between = (min, max) => value => Number.isFinite(value) && value >= min && value <= max;
const scale = between(.65, 1.6);
const oneOf = (...values) => value => values.includes(value);

const bodyPresets = {
  slim: { shoulderScale: .92, chestScale: .88, chestDepth: .9, waistWidth: .87, hipScale: .92, armThickness: .83, legThickness: .87 },
  normal: {},
  // Opt-in adult female proportions, without changing existing presets.
  female: { shoulderScale: .91, chestScale: .96, chestDepth: 1.02, waistWidth: .79, hipScale: 1.18,
    armThickness: .86, legThickness: .94, handSize: .93, footSize: .94, neckThickness: .89 },
  muscular: { shoulderScale: 1.16, chestScale: 1.19, chestDepth: 1.14, waistWidth: 1.05, hipScale: 1.14, armThickness: 1.24, legThickness: 1.2, neckThickness: 1.15 },
  heavy: { shoulderScale: 1.12, chestScale: 1.25, chestDepth: 1.26, waistWidth: 1.37, hipScale: 1.3, armThickness: 1.22, legThickness: 1.29 },
};
const facePresets = {
  round: { jawWidth: 1.14, chinShape: 'round', cheekShape: 'full' },
  oval: {},
  square: { jawWidth: 1.24, chinShape: 'square', cheekShape: 'defined' },
};

export const soleDepth = Object.freeze({ boots: .106, shoes: .095, sandals: .055, barefoot: .045 });
const defaults = {
  body: { preset: 'normal', height: 1.82, chestScale: 1, chestDepth: 1, waistWidth: 1, armLength: 1, armThickness: 1,
    legLength: 1, legThickness: 1, handSize: 1, handPose: 'relaxed', footSize: 1, footHeight: 1, headSize: 1, neckThickness: 1 },
  face: { expression: 'neutral', preset: 'oval', headWidth: 1, headDepth: 1, jawWidth: 1, chinShape: 'tapered', cheekShape: 'soft',
    noseSize: 1, noseShape: 'straight', eyeSize: 1, eyeSpacing: 1, eyeColor: '#47332d', eyebrowShape: 'natural',
    mouthWidth: 1, mouthShape: 'neutral', earSize: 1, facialHair: 'none' },
  skin: { color: '#b87852' },
  hair: { style: 'side_parted', color: '#2b2429' },
};
const defaultColors = {
  jacket: '#c25135', winter_jacket: '#315d90', t_shirt: '#526c81', long_sleeve_shirt: '#607855', sleeveless_vest: '#626548',
  bare: '#b87852', underwear: '#414650', trousers: '#334e5b', shorts: '#99824b', boots: '#342e34', shoes: '#343632', sandals: '#896141', barefoot: '#b87852',
};
const rules = {
  body: { preset: oneOf(...Object.keys(bodyPresets)), height: between(1.2, 2.4),
    shoulderWidth: between(.28,.75), hipWidth: between(.14,.46), chestScale: scale, chestDepth: scale, waistWidth: scale,
    armLength: scale, armThickness: scale, legLength: scale, legThickness: scale, handSize: scale,
    handPose: oneOf('relaxed', 'grip'), footSize: scale, footHeight: scale, headSize: scale, neckThickness: scale },
  face: { expression: oneOf('neutral','serious','smile'), preset: oneOf(...Object.keys(facePresets)), headWidth: scale, headDepth: scale,
    jawWidth: scale, chinShape: oneOf('tapered','round','square'), cheekShape: oneOf('soft','full','defined'),
    noseSize: scale, noseShape: oneOf('straight','button','aquiline'), eyeSize: scale, eyeSpacing: scale,
    eyeColor: color, eyebrowShape: oneOf('natural','straight','arched','angled'), eyebrowColor: color,
    mouthWidth: scale, mouthShape: oneOf('neutral','smile','frown'), earSize: scale,
    facialHair: oneOf('none','mustache','beard','goatee'), facialHairColor: color },
  skin: { color, highlight: color, shadow: color },
  hair: { style: oneOf('bald','buzz_cut','short','side_parted','long','ponytail','bun'), color },
};
const expressions = { neutral: {}, serious: { eyebrowShape: 'angled', mouthShape: 'frown' }, smile: { mouthShape: 'smile' } };
const styles = {
  top: ['jacket','winter_jacket','t_shirt','long_sleeve_shirt','sleeveless_vest','bare'],
  bottom: ['trousers','shorts','underwear'],
  footwear: ['boots','shoes','sandals','barefoot'],
};

const optional = value => value === undefined ? {} : value;

function fields(value, validators, path) {
  if (!value || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new Error(`Invalid character ${path}.`);
  }
  for (const [key, input] of Object.entries(value)) {
    if (!Object.hasOwn(validators, key) || !validators[key](input)) {
      throw new Error(`Invalid character ${path}.${key}.`);
    }
  }
  return value;
}

export function resolveCharacterConfig(config = {}) {
  const any = () => true;
  fields(config, { version: oneOf(1), id: value => typeof value === 'string' && id.test(value),
    body: any, face: any, skin: any, hair: any, clothing: any, accessories: any }, 'config');
  const body = fields(optional(config.body), rules.body, 'body');
  const face = fields(optional(config.face), rules.face, 'face');
  const { shoulderScale = 1, hipScale = 1, ...preset } = bodyPresets[body.preset ?? 'normal'];
  const height = body.height ?? defaults.body.height;
  const clothing = fields(optional(config.clothing), { top: any, bottom: any, footwear: any }, 'clothing');
  const outfit = Object.fromEntries(Object.entries(styles).map(([part, choices]) => {
    const piece = fields(optional(clothing[part]), { style: oneOf(...choices), color, trimColor: color }, 'clothing.'+part);
    const style = piece.style ?? choices[0];
    return [part, { style, color: defaultColors[style], ...piece }];
  }));
  const accessories = config.accessories === undefined ? [] : config.accessories;
  if (!Array.isArray(accessories) || accessories.length > 12) throw new Error('Invalid character accessories.');
  const vector = (min, max) => value => Array.isArray(value) && value.length === 3 &&
    [...value].every(between(min, max));
  for (const entry of accessories) {
    fields(entry, { asset: value => !!value, position: vector(-2,2), rotation: vector(-2*Math.PI,2*Math.PI),
      scale: vector(.01,4) }, 'accessories');
    if (!Object.hasOwn(entry, 'asset')) throw new Error('Invalid character accessory definition.');
  }
  return {
    version: 1,
    id: config.id ?? 'studio-humanoid',
    body: { ...defaults.body, ...preset,
      shoulderWidth: .44 * height / 1.82 * shoulderScale, hipWidth: .206 * height / 1.82 * hipScale, ...body },
    face: { ...defaults.face, ...facePresets[face.preset ?? 'oval'], ...expressions[face.expression ?? 'neutral'], ...face },
    skin: { ...defaults.skin, ...fields(optional(config.skin), rules.skin, 'skin') },
    hair: { ...defaults.hair, ...fields(optional(config.hair), rules.hair, 'hair') },
    clothing: outfit,
    accessories: structuredClone(accessories),
  };
}
