// Input: keyboard typing, tile drafting by click or number keys, buttons.
// Everything funnels into the callbacks main.js registers, so the engine stays
// the single source of truth for what a keystroke means.

export function bindInput(handlers) {
  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      handlers.onLetter(key.toLowerCase());
    } else if (key === 'Backspace') {
      event.preventDefault();
      handlers.onBackspace();
    } else if (key === 'Enter') {
      handlers.onSubmit();
    } else if (key === '1' || key === '2' || key === '3') {
      handlers.onDraftKey(Number(key) - 1);
    } else if (key === 'Escape') {
      handlers.onEscape();
    }
  });

  document.getElementById('draft-row').addEventListener('click', (event) => {
    const tile = event.target.closest('[data-tile]');
    if (tile) handlers.onDraftKey(Number(tile.dataset.tile));
  });

  document.getElementById('btn-submit').addEventListener('click', () => handlers.onSubmit());
  document.getElementById('btn-quit').addEventListener('click', () => handlers.onQuit());
  document.getElementById('btn-restart').addEventListener('click', () => handlers.onRestart());
  document.getElementById('btn-how').addEventListener('click', () => handlers.onHow());
  document.getElementById('btn-rematch').addEventListener('click', () => handlers.onRestart());
  document.getElementById('btn-home').addEventListener('click', () => handlers.onQuit());
  document.getElementById('btn-progress').addEventListener('click', () => handlers.onProgress());
  document.getElementById('btn-progress2').addEventListener('click', () => handlers.onProgress());
  document.getElementById('btn-progress-back').addEventListener('click', () => handlers.onQuit());
  document.getElementById('btn-progress-duel').addEventListener('click', () => handlers.onStartMode('duel'));

  for (const card of document.querySelectorAll('[data-start]')) {
    card.addEventListener('click', () => handlers.onStartMode(card.dataset.start));
  }
}
