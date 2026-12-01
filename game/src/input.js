// Keyboard + mouse input. Holds the held keys; each frame main.js reads a
// movement vector and consumes the one-shot action flags.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    mouseX: 0, mouseY: 0, mouseDown: false, mouseClicked: false,
    // one-shot flags, set by keydown/click, consumed by readActions()
    act: false, eat: false, buildFire: false, buildShelter: false,
    buildWall: false, feed: false, torch: false, pause: false, confirm: false, mute: false,
  };

  const KEY_ACTIONS = {
    KeyE: 'act', KeyQ: 'eat', KeyC: 'buildFire', KeyV: 'buildShelter',
    KeyB: 'buildWall', KeyF: 'feed', KeyT: 'torch', KeyP: 'pause', KeyM: 'mute',
    Enter: 'confirm', Space: 'confirm', KeyR: 'confirm',
  };

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    const action = KEY_ACTIONS[e.code];
    if (action) input[action] = true;
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - rect.left;
    input.mouseY = e.clientY - rect.top;
  }
  function onMouseDown(e) {
    onMouseMove(e);
    input.mouseDown = true;
    input.mouseClicked = true;
  }
  function onMouseUp() {
    input.mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  function moveVector() {
    let mx = 0;
    let my = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
    return { mx, my, sprint: keys.has('ShiftLeft') || keys.has('ShiftRight') };
  }

  // Read this frame's actions and clear the one-shot flags.
  function readActions() {
    const out = {
      ...moveVector(),
      act: input.act, eat: input.eat, buildFire: input.buildFire,
      buildShelter: input.buildShelter, buildWall: input.buildWall,
      feed: input.feed, torch: input.torch,
      pause: input.pause, confirm: input.confirm, mute: input.mute,
      clicked: input.mouseClicked, mouseX: input.mouseX, mouseY: input.mouseY,
    };
    input.act = false; input.eat = false; input.buildFire = false;
    input.buildShelter = false; input.buildWall = false; input.feed = false; input.torch = false; input.pause = false;
    input.confirm = false; input.mute = false; input.mouseClicked = false;
    return out;
  }

  return { readActions };
}
