/* One full track after a visitor gesture; independent of RSVP loading. */
(() => {
  'use strict';
  const audio = document.getElementById('wedding-music');
  const toggle = document.getElementById('music-toggle');
  const label = toggle?.querySelector('[data-music-label]');
  if (!audio || !toggle || !label) return;
  audio.loop = false;
  audio.volume = 0.45;
  let starting = false;
  let failed = false;
  function update() {
    const playing = !audio.paused && !audio.ended;
    const action = failed ? 'Музыка недоступна' : playing ? 'Выключить музыку' : audio.ended ? 'Слушать снова' : 'Включить музыку';
    toggle.setAttribute('aria-pressed', String(playing));
    toggle.setAttribute('aria-label', action);
    toggle.title = action;
    label.textContent = playing ? 'Выключить' : audio.ended ? 'Ещё раз' : 'Музыка';
    toggle.disabled = failed;
  }
  function removeGestureListeners() {
    document.removeEventListener('click', firstClick);
    document.removeEventListener('keydown', firstKey);
  }
  async function play() {
    if (starting || failed) return;
    starting = true;
    if (audio.ended) audio.currentTime = 0;
    try {
      await audio.play();
      removeGestureListeners();
    } catch (error) {
      // A browser may require another explicit press of the music button.
      if (error?.name !== 'NotAllowedError' && error?.name !== 'AbortError') {
        failed = true;
        removeGestureListeners();
      }
    } finally {
      starting = false;
      update();
    }
  }
  function firstClick(event) {
    if (!toggle.contains(event.target)) void play();
  }
  function firstKey(event) {
    if (!event.ctrlKey && !event.metaKey && !event.altKey && ['Enter', ' ', 'ArrowDown', 'PageDown'].includes(event.key) && !toggle.contains(event.target)) void play();
  }
  toggle.addEventListener('click', event => {
    event.stopPropagation();
    removeGestureListeners();
    if (audio.paused || audio.ended) void play();
    else audio.pause();
  });
  ['play', 'pause', 'ended'].forEach(event => audio.addEventListener(event, update));
  audio.addEventListener('error', () => { failed = true; removeGestureListeners(); update(); });
  document.addEventListener('click', firstClick);
  document.addEventListener('keydown', firstKey);
  update();
  // Try immediately; a blocked browser keeps the gesture fallback.
  void play();
})();
