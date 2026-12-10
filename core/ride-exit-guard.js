// Touch devices emit a synthesized click after the finger lifts, hit-tested at dispatch time.
// A tap that starts a camera ride shows the CCTV overlay / BACK button under the finger, so
// that click would land on it and close the ride at once. Only accept a click whose own
// pointerdown happened on the element (mouse, touch, pen) or that is keyboard-generated.
export function guardRideExit(element, onExit) {
  if (!element) return;
  let pressed = false;
  element.addEventListener('pointerdown', () => { pressed = true; });
  element.addEventListener('pointercancel', () => { pressed = false; });
  element.addEventListener('click', event => {
    const intentional = pressed || event.detail === 0;
    pressed = false;
    if (intentional) onExit(event);
  });
}
