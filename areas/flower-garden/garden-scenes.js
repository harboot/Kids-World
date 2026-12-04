// Initial camera compositions. Art and object interaction are refined separately.
export function createGardenScenes(ground) {
  const scene = (id, title, x, z, height, tx, tz, targetHeight) => ({
    id, title,
    position: [x, ground(x, z) + height, z],
    target: [tx, ground(tx, tz) + targetHeight, tz],
  });
  return [
    scene('rabbit-hill', 'Rabbit Hill', 14.3, 5.9, 3.1, 16.5, 11.6, .65),
    scene('apple-orchard', 'Apple Orchard', 9.0, 12.5, 2.5, 11.2, 8.25, 1.35),
    scene('cow-farm', 'Cow Farm', -5.35, -3.15, 2.75, -5.35, -7.5, .8),
    scene('chicken-farm', 'Chicken Farm', 5.1, -3.0, 2.55, 5.1, -6.6, .55),
    scene('fish-duck-pond', 'Fish & Duck Pond', -7.25, 17.75, 3.2, -13.3, 14.2, .1),
    scene('butterfly-garden', 'Butterfly Garden', 9.8, -7.5, 2.5, 12.7, -12.2, .5),
    scene('windmill-garden', 'Windmill Garden', 3.7, 19.4, 3.1, 4.3, 25.5, 2.1),
    scene('picnic-swing', 'Picnic & Swing', -2.2, 20.3, 3.0, -6.4, 20.1, .65),
    scene('wooden-cottage', 'Wooden Cottage', -17.4, -7.0, 3.1, -17.6, -15.2, 1.5),
    scene('balloon-park', 'Balloon Park', .1, 13.5, 2.7, .04, 21.39, 2.3),
  ];
}
