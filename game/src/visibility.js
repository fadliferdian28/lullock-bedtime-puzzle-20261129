// Browser tab visibility: the session's quiet clock must not leap after a long absence.
export function watchVisibility(onHidden, onVisible) {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) onHidden();
    else onVisible();
  });
}
