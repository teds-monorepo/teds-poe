/**
 * Runs on the Ted's POE pages. The Snippet dialog posts the trade snippet on
 * `window`, so it lands here first — then goes straight to the service worker,
 * because the trade API only answers a request made with the extension's host
 * permissions. A fetch from the page itself (or from this content script, which
 * inherits the page's origin) would be rejected by CORS.
 */
window.addEventListener("message", (event) => {
  // A frame on the page can post too; only the hub's own window is trusted.
  if (event.source !== window) return;

  const data = event.data;
  if (!data || data.source !== "TEDSTOOLS") return;

  if (data.type === "EXECUTE_SCRIPT") {
    if (typeof data.script !== "string" || !data.script) return;

    chrome.runtime
      .sendMessage({ type: "RUN_TRADE_SCRIPT", script: data.script })
      .then((res) => {
        if (res && res.ok === false) console.error("[Ted's POE] trade search failed:", res.error);
        else if (res) console.log("[Ted's POE] trade search:", res.total, "results —", res.url);
      })
      .catch((e) => {
        // The worker is normally woken by the message; this only fires if the
        // extension was reloaded out from under an already-open hub tab.
        console.error("[Ted's POE] extension unreachable:", e);
      });
    return;
  }

  if (
    (data.type === "FETCH_POE2_LEAGUES" || data.type === "FETCH_POE2_STAT_TEXTS") &&
    typeof data.requestId === "string"
  ) {
    const { requestId, type, ids } = data;
    // Acknowledge immediately so the page knows the extension is installed
    // and can wait for the network response instead of timing out early.
    window.postMessage({ source: "TEDSTOOLS", type: "FETCH_ACK", requestId }, "*");

    chrome.runtime
      .sendMessage({ type, ids })
      .then((res) => {
        window.postMessage(
          {
            source: "TEDSTOOLS",
            type: "FETCH_RESULT",
            requestId,
            result: res || { ok: false, reason: "Empty extension response" },
          },
          "*"
        );
      })
      .catch((e) => {
        window.postMessage(
          {
            source: "TEDSTOOLS",
            type: "FETCH_RESULT",
            requestId,
            result: { ok: false, reason: e.message || "Extension unreachable" },
          },
          "*"
        );
      });
  }
});
