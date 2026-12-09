const catalog = {
  aria: [
    ['top', 't_shirt', 'Gold T-shirt', '#f3bf67', '#8253ab'],
    ['bottom', 'skirt', 'Lavender skirt', '#a778d3', '#ffdd86'],
    ['dress', 'dress', 'Violet dress', '#9559c8', '#ffd184'],
    ['head', 'bow', 'Star bow', '#f6c65e', '#c88ae5'],
    ['hand', 'wand', 'Magic wand', '#a06cd4', '#ffdf76'],
    ['footwear', 'shoes', 'Lilac shoes', '#a373d0', '#f7d392'],
    ['top', 'jacket', 'Plum jacket', '#733e98', '#efbe73'],
    ['bottom', 'trousers', 'Midnight trousers', '#4a3869', '#bc91db'],
    ['hand', 'bag', 'Starlight handbag', '#d79bcf', '#ffdb88'],
    ['footwear', 'boots', 'Plum boots', '#683a87', '#ebbd78'],
    ['top', 'long_sleeve_shirt', 'Rose long-sleeve top', '#db809c', '#f9cfdf'],
    ['top', 'sleeveless_vest', 'Mint vest', '#61b39e', '#d3f2d0'],
    ['top', 'jacket', 'Ivory jacket', '#f3e0ba', '#b08360', 'ivory-jacket'],
    ['bottom', 'shorts', 'Rose shorts', '#d27c9b', '#f6c6d5'],
    ['bottom', 'skirt', 'Mint pleated skirt', '#6bb6a3', '#dbecbb', 'mint-skirt'],
    ['bottom', 'trousers', 'Cream trousers', '#ded1a8', '#b89e6c', 'cream-trousers'],
    ['head', 'hair-tie', 'Flower hair tie', '#e68da6', '#ffde83'],
    ['head', 'cap', 'Lilac cap', '#a38ccb', '#f6d49b'],
    ['head', 'tiara', 'Gold tiara', '#f0bc61', '#d7a0dd'],
    ['hand', 'racket', 'Mint tennis racket', '#65ad9a', '#fff0be'],
    ['hand', 'umbrella', 'Lavender umbrella', '#b68ad9', '#f3c776'],
    ['footwear', 'sandals', 'Peach sandals', '#ed9e85', '#ffe3ac'],
    ['footwear', 'shoes', 'Mint sneakers', '#77b9a5', '#fff2d9', 'mint-sneakers'],
  ],
  nova: [
    ['top', 'jacket', 'Cherry jacket', '#ab304d', '#ffd0b1'],
    ['bottom', 'shorts', 'Dance shorts', '#62405c', '#f18291'],
    ['dress', 'dress', 'Coral dress', '#d95c72', '#ffe7c7'],
    ['head', 'cap', 'Coral cap', '#b62e51', '#ffe4c4'],
    ['hand', 'bag', 'Cherry handbag', '#ce6275', '#ffd3ae'],
    ['footwear', 'boots', 'Burgundy boots', '#763455', '#f4a6a1'],
  ],
  luma: [
    ['top', 't_shirt', 'Sunshine T-shirt', '#ffc964', '#67bcd8'],
    ['bottom', 'skirt', 'Sky-blue skirt', '#5fadd2', '#ffdf77'],
    ['dress', 'dress', 'Sky-blue dress', '#68b9d2', '#ffe07c'],
    ['head', 'bow', 'Sky-blue ribbon', '#6ab4db', '#ffdc65'],
    ['hand', 'umbrella', 'Sunshine umbrella', '#ffca58', '#62aecb'],
    ['footwear', 'shoes', 'Blue sneakers', '#5e9cc2', '#fff0b0'],
  ],
};

export function wardrobeItems(performer) {
  return catalog[performer.id].map(([slot, style, name, color, trimColor, variant = style]) => ({
    id: `${performer.id}-${variant}`, slot, style, name, color, trimColor,
  }));
}

export function withWardrobeItem(current, item) {
  const next = { ...current, [item.slot]: isWorn(current, item) ? null : item };
  // Keep the previous separates available when the dress is taken off.
  if (item.slot === 'top' || item.slot === 'bottom') next.dress = null;
  return next;
}

export function isWorn(outfit, item) {
  if (outfit.dress && (item.slot === 'top' || item.slot === 'bottom')) return false;
  return outfit[item.slot]?.id === item.id;
}
