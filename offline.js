/* Offline reading: registers sw.js (see that file). Only where service workers are allowed
   (https, as on GitHub Pages, or localhost). Nothing changes when they are not available. */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
