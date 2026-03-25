export function jsonFormatterSkeleton(params: Record<string, unknown>): string {
  const initJson = (params.json as string) || '';

  const safeJson = initJson
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$/g, '\\$');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>JSON Formatter</title>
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
      gap: 20px;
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
    .main { width: 100%; max-width: 900px; display: flex; flex-direction: column; gap: 16px; }
    .input-section, .output-section {
      background: #111;
      border: 1px solid #1e1e1e;
      border-radius: 14px;
      overflow: hidden;
    }
    .section-header {
      padding: 10px 16px;
      border-bottom: 1px solid #1a1a1a;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .section-title {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #555;
    }
    .action-btns { display: flex; gap: 8px; flex-wrap: wrap; }
    .btn {
      background: #1a1a1a;
      border: 1px solid #2a2a2a;
      color: #aaa;
      padding: 6px 14px;
      border-radius: 7px;
      cursor: pointer;
      font-size: 12px;
      font-family: inherit;
      transition: all 0.15s;
      white-space: nowrap;
    }
    .btn:hover { border-color: #6366f1; color: #6366f1; }
    .btn.primary { background: #6366f1; border-color: #6366f1; color: #fff; }
    .btn.primary:hover { background: #4f46e5; }
    .btn.danger { border-color: #7f1d1d; color: #f87171; }
    .btn.danger:hover { border-color: #dc2626; color: #fca5a5; }
    textarea {
      width: 100%;
      background: transparent;
      border: none;
      color: #fafafa;
      font-family: 'Menlo', 'Monaco', 'Courier New', monospace;
      font-size: 13px;
      padding: 16px;
      resize: none;
      outline: none;
      min-height: 200px;
      line-height: 1.6;
      tab-size: 2;
    }
    .output-body {
      padding: 16px;
      min-height: 200px;
      overflow-x: auto;
    }
    pre {
      font-family: 'Menlo', 'Monaco', 'Courier New', monospace;
      font-size: 13px;
      line-height: 1.7;
      white-space: pre-wrap;
      word-break: break-all;
      margin: 0;
    }
    /* Syntax highlighting */
    .j-key    { color: #a5b4fc; }
    .j-str    { color: #86efac; }
    .j-num    { color: #fbbf24; }
    .j-bool   { color: #f472b6; }
    .j-null   { color: #94a3b8; }
    .j-punct  { color: #64748b; }

    .status-bar {
      padding: 8px 16px;
      border-top: 1px solid #1a1a1a;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .status-ok  { font-size: 12px; color: #22c55e; }
    .status-err { font-size: 12px; color: #f87171; }
    .status-info { font-size: 12px; color: #555; }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: #1a1a1a;
      border: 1px solid #2a2a2a;
      border-radius: 6px;
      padding: 2px 8px;
      font-size: 11px;
      color: #666;
    }
  </style>
</head>
<body>
  <button id="done-btn" onclick="window.parent.postMessage('dissolve','*')">✕ Done</button>
  <h1>JSON Formatter</h1>

  <div class="main">
    <div class="input-section">
      <div class="section-header">
        <span class="section-title">Input</span>
        <div class="action-btns">
          <button class="btn primary" id="formatBtn">Format</button>
          <button class="btn" id="minifyBtn">Minify</button>
          <button class="btn" id="validateBtn">Validate</button>
        </div>
      </div>
      <textarea id="inputArea" placeholder='Paste JSON here, e.g. {"name":"Alice","age":30}'></textarea>
      <div class="status-bar" id="statusBar">
        <span class="status-info">Ready</span>
      </div>
    </div>

    <div class="output-section">
      <div class="section-header">
        <span class="section-title">Output</span>
        <div class="action-btns">
          <span class="badge" id="sizeBadge">0 B</span>
          <button class="btn" id="copyBtn">Copy</button>
        </div>
      </div>
      <div class="output-body">
        <pre id="outputPre"></pre>
      </div>
    </div>
  </div>

  <script>
    const inputArea = document.getElementById('inputArea');
    const outputPre = document.getElementById('outputPre');
    const statusBar = document.getElementById('statusBar');
    const sizeBadge = document.getElementById('sizeBadge');
    const formatBtn = document.getElementById('formatBtn');
    const minifyBtn = document.getElementById('minifyBtn');
    const validateBtn = document.getElementById('validateBtn');
    const copyBtn = document.getElementById('copyBtn');

    let lastOutput = '';

    function setStatus(type, msg) {
      statusBar.innerHTML = '<span class="status-' + type + '">' + escHtml(msg) + '</span>';
    }

    function escHtml(s) {
      return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }

    function formatSize(n) {
      if (n < 1024) return n + ' B';
      if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
      return (n / (1024 * 1024)).toFixed(1) + ' MB';
    }

    function syntaxHighlight(json) {
      return json.replace(
        /("(\\\\u[a-zA-Z0-9]{4}|\\\\[^u]|[^\\\\"])*"(\\s*:)?|\\b(true|false|null)\\b|-?\\d+(?:\\.\\d*)?(?:[eE][+\\-]?\\d+)?|[{}\\[\\]:,])/g,
        match => {
          if (/^"/.test(match)) {
            if (/:$/.test(match)) return '<span class="j-key">' + escHtml(match) + '</span>';
            return '<span class="j-str">' + escHtml(match) + '</span>';
          }
          if (/true|false/.test(match)) return '<span class="j-bool">' + match + '</span>';
          if (/null/.test(match)) return '<span class="j-null">' + match + '</span>';
          if (/[{}\\[\\]:,]/.test(match)) return '<span class="j-punct">' + match + '</span>';
          return '<span class="j-num">' + match + '</span>';
        }
      );
    }

    function renderOutput(text) {
      lastOutput = text;
      outputPre.innerHTML = syntaxHighlight(text);
      sizeBadge.textContent = formatSize(new Blob([text]).size);
    }

    formatBtn.addEventListener('click', () => {
      const raw = inputArea.value.trim();
      if (!raw) { setStatus('info', 'Nothing to format.'); return; }
      try {
        const parsed = JSON.parse(raw);
        const pretty = JSON.stringify(parsed, null, 2);
        renderOutput(pretty);
        const keys = countKeys(parsed);
        setStatus('ok', 'Valid JSON — ' + keys + ' keys, depth ' + getDepth(parsed));
      } catch (e) {
        setStatus('err', e.message);
        outputPre.innerHTML = '';
      }
    });

    minifyBtn.addEventListener('click', () => {
      const raw = inputArea.value.trim();
      if (!raw) { setStatus('info', 'Nothing to minify.'); return; }
      try {
        const parsed = JSON.parse(raw);
        const mini = JSON.stringify(parsed);
        renderOutput(mini);
        setStatus('ok', 'Minified — ' + formatSize(new Blob([mini]).size));
      } catch (e) {
        setStatus('err', e.message);
      }
    });

    validateBtn.addEventListener('click', () => {
      const raw = inputArea.value.trim();
      if (!raw) { setStatus('info', 'Nothing to validate.'); return; }
      try {
        const parsed = JSON.parse(raw);
        const type = Array.isArray(parsed) ? 'array' : typeof parsed;
        setStatus('ok', 'Valid JSON — type: ' + type + ', ' + countKeys(parsed) + ' top-level keys');
      } catch (e) {
        const pos = e.message.match(/position (\\d+)/);
        const hint = pos ? ' (near position ' + pos[1] + ')' : '';
        setStatus('err', 'Invalid JSON: ' + e.message + hint);
      }
    });

    copyBtn.addEventListener('click', () => {
      if (!lastOutput) return;
      navigator.clipboard.writeText(lastOutput).then(() => {
        copyBtn.textContent = 'Copied!';
        setTimeout(() => copyBtn.textContent = 'Copy', 1500);
      });
    });

    function countKeys(obj) {
      if (typeof obj !== 'object' || obj === null) return 0;
      return Array.isArray(obj) ? obj.length : Object.keys(obj).length;
    }

    function getDepth(obj, d = 0) {
      if (typeof obj !== 'object' || obj === null) return d;
      const vals = Array.isArray(obj) ? obj : Object.values(obj);
      if (!vals.length) return d;
      return Math.max(...vals.map(v => getDepth(v, d + 1)));
    }

    // Auto-format on Tab key in textarea
    inputArea.addEventListener('keydown', e => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = inputArea.selectionStart;
        inputArea.value = inputArea.value.substring(0, s) + '  ' + inputArea.value.substring(inputArea.selectionEnd);
        inputArea.selectionStart = inputArea.selectionEnd = s + 2;
      }
    });

    // Pre-fill
    const initJson = \`${safeJson}\`;
    if (initJson.trim()) {
      inputArea.value = initJson;
      formatBtn.click();
    }
  </script>
</body>
</html>`;
}
