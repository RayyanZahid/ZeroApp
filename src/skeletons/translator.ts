export function translatorSkeleton(params: Record<string, unknown>): string {
  const initText = (params.text as string) || '';
  const initFrom = (params.from as string) || 'en';
  const initTo = (params.to as string) || 'es';

  const safeText = initText
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$/g, '\\$');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Translator</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #0a0a0a;
      color: #fafafa;
      font-family: system-ui, -apple-system, sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 40px 16px 32px;
      gap: 24px;
    }
    #done-btn {
      position: fixed;
      top: 16px;
      right: 16px;
      background: transparent;
      border: 1px solid #333;
      color: #888;
      padding: 6px 14px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
      transition: all 0.2s;
      z-index: 9999;
    }
    #done-btn:hover { border-color: #6366f1; color: #6366f1; }
    h1 { font-size: 1.8rem; font-weight: 700; letter-spacing: -0.03em; }
    .main { width: 100%; max-width: 860px; display: flex; flex-direction: column; gap: 16px; }
    .lang-bar {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    select {
      flex: 1;
      background: #111;
      border: 1px solid #222;
      color: #fafafa;
      padding: 10px 14px;
      border-radius: 10px;
      font-size: 14px;
      font-family: inherit;
      cursor: pointer;
      outline: none;
      transition: border-color 0.2s;
    }
    select:focus { border-color: #6366f1; }
    .swap-btn {
      background: #111;
      border: 1px solid #333;
      color: #888;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      cursor: pointer;
      font-size: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: all 0.2s;
    }
    .swap-btn:hover { border-color: #6366f1; color: #6366f1; }
    .panels {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }
    @media (max-width: 600px) { .panels { grid-template-columns: 1fr; } }
    .panel {
      background: #111;
      border: 1px solid #1e1e1e;
      border-radius: 14px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .panel-header {
      padding: 10px 16px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #555;
      border-bottom: 1px solid #1a1a1a;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    textarea {
      background: transparent;
      border: none;
      color: #fafafa;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 15px;
      padding: 16px;
      resize: none;
      outline: none;
      min-height: 220px;
      line-height: 1.6;
    }
    .output-area {
      padding: 16px;
      min-height: 220px;
      font-size: 15px;
      line-height: 1.6;
      color: #a5b4fc;
      white-space: pre-wrap;
    }
    .panel-footer {
      padding: 10px 16px;
      border-top: 1px solid #1a1a1a;
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 42px;
    }
    .char-count { font-size: 11px; color: #444; }
    .copy-btn {
      background: transparent;
      border: 1px solid #333;
      color: #888;
      padding: 5px 12px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 12px;
      font-family: inherit;
      transition: all 0.15s;
    }
    .copy-btn:hover { border-color: #6366f1; color: #6366f1; }
    .status {
      font-size: 13px;
      color: #555;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .spinner {
      width: 14px;
      height: 14px;
      border: 2px solid #333;
      border-top-color: #6366f1;
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
      display: none;
    }
    .spinner.active { display: block; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .error { color: #f87171; font-size: 13px; }
  </style>
</head>
<body>
  <button id="done-btn" onclick="window.parent.postMessage('dissolve','*')">✕ Done</button>
  <h1>Translator</h1>

  <div class="main">
    <div class="lang-bar">
      <select id="fromLang"></select>
      <button class="swap-btn" id="swapBtn" title="Swap languages">⇄</button>
      <select id="toLang"></select>
    </div>

    <div class="panels">
      <div class="panel">
        <div class="panel-header">
          <span>Source</span>
          <div class="spinner" id="spinner"></div>
        </div>
        <textarea id="sourceText" placeholder="Type to translate..."></textarea>
        <div class="panel-footer">
          <span class="char-count" id="charCount">0 characters</span>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <span>Translation</span>
          <span class="status" id="statusMsg"></span>
        </div>
        <div class="output-area" id="outputArea"></div>
        <div class="panel-footer">
          <span></span>
          <button class="copy-btn" id="copyBtn">Copy</button>
        </div>
      </div>
    </div>
  </div>

  <script>
    const LANGUAGES = {
      'en': 'English', 'es': 'Spanish', 'fr': 'French', 'de': 'German',
      'it': 'Italian', 'pt': 'Portuguese', 'ja': 'Japanese', 'ko': 'Korean',
      'zh': 'Chinese', 'ar': 'Arabic', 'ru': 'Russian', 'hi': 'Hindi',
      'nl': 'Dutch', 'pl': 'Polish', 'tr': 'Turkish', 'sv': 'Swedish',
      'da': 'Danish', 'fi': 'Finnish', 'no': 'Norwegian', 'uk': 'Ukrainian'
    };

    const fromLang = document.getElementById('fromLang');
    const toLang = document.getElementById('toLang');
    const sourceText = document.getElementById('sourceText');
    const outputArea = document.getElementById('outputArea');
    const charCount = document.getElementById('charCount');
    const statusMsg = document.getElementById('statusMsg');
    const spinner = document.getElementById('spinner');
    const copyBtn = document.getElementById('copyBtn');

    Object.entries(LANGUAGES).forEach(([code, name]) => {
      fromLang.add(new Option(name, code));
      toLang.add(new Option(name, code));
    });

    fromLang.value = '${initFrom}' in LANGUAGES ? '${initFrom}' : 'en';
    toLang.value = '${initTo}' in LANGUAGES ? '${initTo}' : 'es';
    if (fromLang.value === toLang.value) {
      toLang.value = fromLang.value === 'en' ? 'es' : 'en';
    }

    let debounceTimer = null;
    let lastTranslated = '';

    sourceText.value = \`${safeText}\`;
    charCount.textContent = sourceText.value.length + ' characters';

    async function translate() {
      const text = sourceText.value.trim();
      if (!text) { outputArea.textContent = ''; statusMsg.textContent = ''; return; }
      if (text === lastTranslated) return;
      lastTranslated = text;

      spinner.classList.add('active');
      statusMsg.textContent = '';
      outputArea.textContent = '';

      const from = fromLang.value;
      const to = toLang.value;
      const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=' + from + '|' + to;

      try {
        const res = await fetch(url);
        const json = await res.json();
        spinner.classList.remove('active');
        if (json.responseStatus === 200) {
          outputArea.textContent = json.responseData.translatedText;
          statusMsg.textContent = '';
        } else {
          outputArea.textContent = '';
          statusMsg.innerHTML = '<span class="error">Error: ' + (json.responseDetails || 'Translation failed') + '</span>';
        }
      } catch (e) {
        spinner.classList.remove('active');
        statusMsg.innerHTML = '<span class="error">Network error</span>';
      }
    }

    sourceText.addEventListener('input', () => {
      charCount.textContent = sourceText.value.length + ' characters';
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(translate, 500);
    });

    fromLang.addEventListener('change', () => { lastTranslated = ''; translate(); });
    toLang.addEventListener('change', () => { lastTranslated = ''; translate(); });

    document.getElementById('swapBtn').addEventListener('click', () => {
      const tmp = fromLang.value;
      fromLang.value = toLang.value;
      toLang.value = tmp;
      const outText = outputArea.textContent;
      if (outText) { sourceText.value = outText; charCount.textContent = outText.length + ' characters'; }
      lastTranslated = '';
      translate();
    });

    copyBtn.addEventListener('click', () => {
      const text = outputArea.textContent;
      if (!text) return;
      navigator.clipboard.writeText(text).then(() => {
        copyBtn.textContent = 'Copied!';
        setTimeout(() => copyBtn.textContent = 'Copy', 1500);
      });
    });

    if (sourceText.value.trim()) translate();
  </script>
</body>
</html>`;
}
