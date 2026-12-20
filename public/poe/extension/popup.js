/**
 * The extension popup — the Save side of the runner.
 *
 * trade-hook.js captures the last search run on the trade site and the worker
 * stores it under `capturedSearch`; this reads that one slot back so it can be
 * copied into a Trade config. Nothing is saved here: the app owns saved
 * searches, and a second list in extension storage would need its own sync.
 */
const $ = (sel) => document.querySelector(sel);

let payloadText = '';

function setMeta(text, isError) {
  const el = $('#meta');
  el.textContent = text;
  el.className = isError ? 'note error' : 'note';
}

function formatTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function load() {
  const stored = await chrome.storage.local.get('capturedSearch');
  const capture = stored ? stored.capturedSearch : null;

  // Validated in the app too, but a capture from an older build could be
  // anything — refuse it here rather than hand over a broken config.
  const payload = capture && capture.payload;
  if (
    !payload ||
    typeof payload !== 'object' ||
    !payload.query ||
    typeof payload.query !== 'object'
  ) {
    payloadText = '';
    $('#output').textContent = 'No saved search yet.';
    setMeta('Run a search on pathofexile.com with this extension installed, then press Refresh.');
    $('#copy').disabled = true;
    return;
  }

  payloadText = JSON.stringify(payload, null, 2);
  $('#output').textContent = payloadText;
  $('#copy').disabled = false;

  const parts = [];
  if (capture.league) parts.push(capture.league);
  const at = formatTime(capture.at);
  if (at) parts.push(at);
  setMeta(parts.length ? `Captured — ${parts.join(' · ')}` : 'Captured search');
}

async function copyPayload() {
  if (!payloadText) return;
  const btn = $('#copy');
  let ok = false;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(payloadText);
      ok = true;
    } catch (e) {
      ok = false;
    }
  }

  if (!ok) {
    // Extension pages can use the clipboard API, but it still fails on a page
    // that has not been focused yet — the textarea route has no such rule.
    const ta = document.createElement('textarea');
    ta.value = payloadText;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, payloadText.length);
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
  }

  if (!ok) {
    setMeta('Could not copy — select the text above and copy it by hand.', true);
    return;
  }
  btn.textContent = 'Copied';
  setTimeout(() => {
    btn.textContent = 'Copy payload';
  }, 1500);
}

async function init() {
  $('#refresh').addEventListener('click', () => load());
  $('#copy').addEventListener('click', copyPayload);

  try {
    await load();
  } catch (e) {
    setMeta(`Could not read the saved search — ${e.message}`, true);
  }
}

init();
