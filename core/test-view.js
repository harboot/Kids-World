// `&view=test` in the page URL (for example ?area=little-town&scene=burger-shop&view=test) is a
// development aid: scenes start with every box item already placed in the layout of their
// introduction and skip that introduction, so gameplay can be tried without arranging the room.
// Without the parameter nothing changes.
export function isTestView(url) {
  return new URL(url).searchParams.get('view') === 'test';
}
