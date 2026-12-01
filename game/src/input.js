// Keyboard + mouse input: arrows/WASD steer, Space or click dashes, R/Enter restarts.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    up: false,
    down: false,
    left: false,
    right: false,
    dashQueued: false,
    restartQueued: false,
    startQueued: false,
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
  };

  function refresh() {
    state.up = keys.has('ArrowUp') || keys.has('KeyW');
    state.down = keys.has('ArrowDown') || keys.has('KeyS');
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') state.dashQueued = true;
    if (event.code === 'KeyR' || event.code === 'Enter') {
      state.restartQueued = true;
      state.startQueued = true;
    }
    refresh();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    refresh();
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    state.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    state.mouseDown = true;
    state.dashQueued = true;
    state.startQueued = true;
  });
  window.addEventListener('mouseup', () => {
    state.mouseDown = false;
  });
  return state;
}
