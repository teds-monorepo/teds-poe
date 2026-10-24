/**
 * Captures the search body the trade site sends, so a search built on the site
 * can be saved into Ted's POE later. Runs in the page's MAIN world — an
 * isolated content script can't see the page's fetch/XHR — and hands the body
 * to trade-bridge.js through a CustomEvent, because this world has no
 * chrome.runtime.
 */
(() => {
  // Injected once per navigation; MANIFEST runs it at document_start, before
  // the site replaces fetch itself.
  if (window.__tedsPoeHook) return;
  window.__tedsPoeHook = true;

  const EVENT = "TEDSTOOLS_CAPTURE";
  // /api/trade2/search/<realm>/<league> — the POST that actually runs a search.
  const SEARCH_RE = /\/api\/trade2\/search\/([^/?#]+)\/([^/?#]+)/;

  function capture(url, body) {
    const match = SEARCH_RE.exec(String(url));
    if (!match || body == null) return;

    // A stream or FormData can't be read without disturbing the request, and
    // would not be a trade payload anyway.
    if (typeof body !== "string") return;

    let payload;
    try {
      payload = JSON.parse(body);
    } catch (e) {
      return;
    }
    if (!payload || typeof payload !== "object" || typeof payload.query !== "object") return;

    try {
      // detail must be a primitive: an object created in this world is not
      // usable as an object from the isolated world that listens for it.
      window.dispatchEvent(
        new CustomEvent(EVENT, {
          detail: JSON.stringify({
            realm: decodeURIComponent(match[1]),
            league: decodeURIComponent(match[2]),
            payload,
          }),
        })
      );
    } catch (e) {
      /* capture is best-effort — never break the site's own search */
    }
  }

  const origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = function (input, init) {
      try {
        const url = typeof input === "string" ? input : input && input.url;
        const method = (init && init.method) || "GET";
        if (String(method).toUpperCase() === "POST") capture(url, init && init.body);
      } catch (e) {
        /* ignore */
      }
      return origFetch.apply(this, arguments);
    };
  }

  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url) {
    try {
      this.__tedsPoe = { method: String(method).toUpperCase(), url: String(url) };
    } catch (e) {
      /* ignore */
    }
    return origOpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function (body) {
    try {
      if (this.__tedsPoe && this.__tedsPoe.method === "POST") {
        capture(this.__tedsPoe.url, body);
      }
    } catch (e) {
      /* ignore */
    }
    return origSend.apply(this, arguments);
  };
})();
