// input.js — mouse and keyboard, translated into named actions for main.js.
// Elements declare data-action; keys map to the same vocabulary:
// 1-9 play/select, E end turn, M map peek, Esc close/cancel.

export function bindInput(handlers) {
  document.getElementById('stage').addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (el) {
      handlers.onAction(el.dataset.action, el.dataset, event);
      return;
    }
    // Clicking the dimmed backdrop closes an overlay.
    if (event.target.closest('.overlay-dim')) handlers.onAction('overlay-close', {}, event);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '9') handlers.onAction('hotkey-number', { n: Number(key) }, event);
    else if (key === 'e') handlers.onAction('end-turn', {}, event);
    else if (key === 'm') handlers.onAction('map-peek', {}, event);
    else if (key === 'escape') handlers.onAction('escape', {}, event);
    else if (key === 'enter' || key === ' ') handlers.onAction('confirm', {}, event);
  });
}

// Scale the fixed 1280x720 stage to fit the window, letterboxed.
export function fitStage() {
  const stage = document.getElementById('stage');
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `scale(${scale})`;
  window.addEventListener('resize', () => {
    const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.transform = `scale(${s})`;
  });
}
