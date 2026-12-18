export function bindShortcuts(actions) {
  document.addEventListener('keydown', event => {
    if (document.querySelector('dialog[open]')) return;
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
    if (event.target.matches('input, textarea, select, [contenteditable]')) return;
    if (event.key === ' ' && event.target.matches('button, a')) return;
    const button = actions[event.key.toLowerCase()];
    if (!button?.getClientRects?.().length || button.disabled) return;
    event.preventDefault();
    button.click();
  });
}
