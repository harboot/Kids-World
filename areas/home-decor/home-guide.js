import { attachTapGuide } from '../../core/hand-guide.js';

// Hand guide of Home Decor (core/hand-guide.js): after a few idle seconds a hand taps something the child can use, so
// the child always knows what to click. Floor stains come first (tap to mop). After that the things tapped least
// recently go first, so the hand tours the room instead of repeating one object. A hint that nobody taps within
// `staleSeconds` is skipped (it may be hidden behind something). It only marks targets (guideRepeat), never changes play.
export function attachHomeDecorGuide(room, { delay = 2, max = 2, staleSeconds = 10 } = {}) {
  const targets = room.tapTargets.filter(target => target.guide !== false && target.object);
  const lastTap = new Map(targets.map(target => [target, -1]));
  let clock = 0, stale = 0, watching = null;
  const shown = target => { for (let node = target.pickObject ?? target.object; node; node = node.parent) if (!node.visible) return false; return true; };
  const isStain = target => /spill|stain/.test(target.id ?? '');
  for (const target of targets) {
    const original = target.onTap;
    target.onTap = (...args) => { lastTap.set(target, ++clock); return original?.apply(target, args); };
  }
  const sources = () => targets.filter(target => target.enabled?.() !== false && shown(target))
    .sort((a, b) => (isStain(b) - isStain(a)) || (lastTap.get(a) - lastTap.get(b)))
    .map(target => ({ target }));
  const guide = attachTapGuide(room, { sources, max, delay, targets });
  const update = room.update;
  room.update = (dt, viewer) => {
    update?.(dt, viewer);
    const current = guide.hints.find(Boolean)?.target ?? null;
    if (!current || current !== watching) { watching = current; stale = 0; return; }
    stale += dt;
    if (stale >= staleSeconds) { lastTap.set(current, ++clock); stale = 0; watching = null; guide.notify(); }
  };
  return room;
}
