const moveCodes = { KeyW: 'forward', KeyA: 'left', KeyS: 'backward', KeyD: 'right' };
const lookCodes = { ArrowUp: 'lookUp', ArrowDown: 'lookDown', ArrowLeft: 'lookLeft', ArrowRight: 'lookRight' };
const inputCodes = { ...moveCodes, ...lookCodes };
const stickTurnSpeed = 2.4;

export function releaseCapture(element, pointerId) {
  try {
    if (element.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId);
  } catch (error) {
    if (error.name !== 'NotFoundError') throw error;
  }
}

export function createControls(THREE, { game, canvas, joystick, thumb, playing, seated, touchMode, steeringMode = () => false, driving = () => false, guidedExploration = () => false, fixedScene = () => false, look, jump, interact, pause }) {
  const keys = new Set();
  const presses = new Map();
  const stickAxis = new THREE.Vector2();
  const mouseDelta = new THREE.Vector2();
  const motion = new THREE.Vector2();
  let stickPointer = null;
  let lookPointer = null;
  let mouseLocked = false;

  function resetStick() {
    stickPointer = null;
    stickAxis.set(0, 0);
    thumb.style.transform = '';
  }

  function clearInput() {
    keys.clear();
    const pointerIds = [...presses.keys()];
    presses.clear();
    lookPointer = null;
    mouseDelta.set(0, 0);
    const capturedStick = stickPointer;
    resetStick();
    for (const pointerId of pointerIds) releaseCapture(canvas, pointerId);
    if (capturedStick !== null) releaseCapture(joystick, capturedStick);
  }

  function releaseMouse() {
    mouseLocked = false;
    try {
      if (document.pointerLockElement === canvas) document.exitPointerLock?.()?.catch(() => {});
    } catch {
      // The document can lose pointer lock while it is being suspended.
    }
  }

  canvas.addEventListener('click', () => {
    if (!playing() || fixedScene() || touchMode() || guidedExploration() || document.pointerLockElement === canvas) return;
    // The arrow keys and the interaction button are available without a lock.
    try {
      canvas.requestPointerLock?.()?.catch(() => {});
    } catch {
      // Arrow keys remain available if the browser declines pointer lock.
    }
  });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) {
      if (playing()) mouseLocked = true;
      else releaseMouse();
    } else {
      const wasLocked = mouseLocked;
      mouseLocked = false;
      if (wasLocked && playing() && !touchMode()) pause();
    }
  });

  window.addEventListener('mousemove', event => {
    if (!playing() || document.pointerLockElement !== canvas) return;
    mouseDelta.x += event.movementX;
    mouseDelta.y += event.movementY;
  }, { passive: true });

  window.addEventListener('keydown', event => {
    if (event.code === 'Escape' && playing()) {
      if (!event.repeat) pause();
      return;
    }
    if (!playing() || fixedScene()) return;
    if (event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) {
        if (guidedExploration()) interact();
        else if (touchMode() || !interact()) jump();
      }
      return;
    }
    const action = inputCodes[event.code];
    if (!action) return;
    event.preventDefault();
    keys.add(action);
  });

  window.addEventListener('keyup', event => keys.delete(inputCodes[event.code]));

  function adjustStick(event) {
    if (event.pointerId !== stickPointer) return;
    const bounds = joystick.getBoundingClientRect();
    const radius = bounds.width * 0.32;
    stickAxis.set(
      (event.clientX - bounds.left - bounds.width / 2) / radius,
      (event.clientY - bounds.top - bounds.height / 2) / radius,
    ).clampLength(0, 1);
    thumb.style.transform = `translate(${stickAxis.x * radius}px, ${stickAxis.y * radius}px)`;
  }

  joystick.addEventListener('pointerdown', event => {
    if (!playing() || fixedScene() || seated() || guidedExploration() || !touchMode() || stickPointer !== null) return;
    event.preventDefault();
    stickPointer = event.pointerId;
    joystick.setPointerCapture(event.pointerId);
    adjustStick(event);
  });
  joystick.addEventListener('pointermove', adjustStick);
  for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    joystick.addEventListener(eventName, event => {
      if (event.pointerId === stickPointer) resetStick();
    });
  }

  canvas.addEventListener('pointerdown', event => {
    if (!playing() || fixedScene() || (!touchMode() && !guidedExploration())) return;
    const { pointerId, clientX: x, clientY: y } = event;
    canvas.setPointerCapture(pointerId);
    presses.set(pointerId, { startX: x, startY: y, x, y, moved: false, time: performance.now() });
    const bounds = canvas.getBoundingClientRect();
    if (lookPointer === null && (guidedExploration() || x >= bounds.left + bounds.width / 2)) lookPointer = pointerId;
  });

  function trackPress(event) {
    const press = presses.get(event.pointerId);
    if (!press) return;
    press.moved ||= Math.hypot(event.clientX - press.startX, event.clientY - press.startY) >= 9;
    if (press.moved && lookPointer === event.pointerId) {
      const horizontal = guidedExploration() || !steeringMode() || seated() || driving() ? (event.clientX - press.x) * 0.004 : 0;
      look(horizontal, (event.clientY - press.y) * 0.004);
      press.x = event.clientX;
      press.y = event.clientY;
    }
    return press;
  }

  function releasePress(event) {
    presses.delete(event.pointerId);
    if (lookPointer === event.pointerId) lookPointer = null;
  }

  canvas.addEventListener('pointermove', trackPress);
  canvas.addEventListener('pointerup', event => {
    const press = trackPress(event);
    releasePress(event);
    if (playing() && !guidedExploration() && press && !press.moved && performance.now() - press.time < 450) jump();
  });
  canvas.addEventListener('pointercancel', releasePress);
  canvas.addEventListener('lostpointercapture', releasePress);
  game.addEventListener('contextmenu', event => {
    if (playing()) event.preventDefault();
  });
  window.addEventListener('blur', clearInput);

  function sample(dt) {
    if (fixedScene()) return motion.set(0, 0);
    const horizontal = Number(keys.has('lookRight')) - Number(keys.has('lookLeft'));
    const vertical = Number(keys.has('lookDown')) - Number(keys.has('lookUp'));
    const activeStick = stickAxis.lengthSq() > 0.01;
    const steering = !guidedExploration() && steeringMode() && !driving();
    const stickTurn = activeStick && steering ? stickAxis.x * stickTurnSpeed : 0;
    const sideways = Number(keys.has('right')) - Number(keys.has('left'));
    const keyTurn = steering ? sideways * 1.65 : 0;
    const dx = (horizontal * 1.65 + keyTurn + stickTurn) * dt + mouseDelta.x * 0.0022;
    const dy = vertical * dt * 1.65 + mouseDelta.y * 0.0022;
    mouseDelta.set(0, 0);
    if (dx || dy) look(dx, dy);

    if (guidedExploration()) return motion.set(0, 0);
    const strafe = steering ? 0 : sideways;
    const advance = Number(keys.has('backward')) - Number(keys.has('forward'));
    motion.set(strafe, advance);
    if (activeStick) {
      if (!steering) motion.x += stickAxis.x;
      motion.y += stickAxis.y;
    }
    return motion.clampLength(0, 1);
  }

  return {
    clear: clearInput,
    sample,
    releaseMouse,
  };
}
