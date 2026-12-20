/**
 * The isolated half of the Save feature: relay only. trade-hook.js can see the
 * page's requests but not chrome.runtime; this script has the extension APIs
 * but not the page's objects. Together they put the captured search in
 * chrome.storage.local, where the Trade tab reads it back.
 */
window.addEventListener('TEDSTOOLS_CAPTURE', (event) => {
  if (typeof event.detail !== 'string') return;

  let capture;
  try {
    capture = JSON.parse(event.detail);
  } catch (e) {
    return;
  }

  chrome.runtime
    .sendMessage({ type: 'SAVE_CAPTURE', capture })
    .then((res) => {
      if (res && res.ok === false) {
        console.error("[Ted's POE] could not save the captured search:", res.error);
      } else {
        console.log(
          "[Ted's POE] saved",
          capture.league,
          'search — click the extension icon to copy payload'
        );
      }
    })
    .catch((e) => {
      // Only happens if the extension was reloaded under an open trade tab.
      console.error("[Ted's POE] extension unreachable:", e);
    });
});
