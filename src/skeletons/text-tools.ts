export function textToolsSkeleton(params: Record<string, unknown>): string {
  const initialText = (params.text as string) || '';
  const autoOperation = (params.operation as string) || '';

  const safeText = initialText
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$/g, '\\$');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Text Tools</title>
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
    .main { width: 100%; max-width: 760px; display: flex; flex-direction: column; gap: 16px; }
    textarea {
      width: 100%;
      height: 200px;
      background: #111;
      border: 1px solid #222;
      border-radius: 12px;
      color: #fafafa;
      font-family: 'Menlo', 'Monaco', 'Courier New', monospace;
      font-size: 14px;
      padding: 16px;
      resize: vertical;
      outline: none;
      transition: border-color 0.2s;
      line-height: 1.6;
    }
    textarea:focus { border-color: #6366f1; }
    .ops-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .op-btn {
      background: #111;
      border: 1px solid #222;
      color: #aaa;
      padding: 8px 16px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
      font-family: inherit;
      transition: all 0.15s;
      white-space: nowrap;
    }
    .op-btn:hover { border-color: #6366f1; color: #6366f1; background: #13131f; }
    .op-btn.active { background: #6366f1; border-color: #6366f1; color: #fff; }
    .results {
      background: #111;
      border: 1px solid #1e1e1e;
      border-radius: 12px;
      padding: 20px;
      min-height: 80px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .results-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #555;
    }
    .result-text {
      font-family: 'Menlo', 'Monaco', 'Courier New', monospace;
      font-size: 14px;
      color: #a5b4fc;
      white-space: pre-wrap;
      word-break: break-all;
      line-height: 1.6;
    }
    .stats-row {
      display: flex;
      gap: 24px;
      flex-wrap: wrap;
    }
    .stat-item { display: flex; flex-direction: column; gap: 2px; }
    .stat-val { font-size: 1.4rem; font-weight: 700; color: #6366f1; letter-spacing: -0.02em; }
    .stat-lbl { font-size: 11px; color: #555; text-transform: uppercase; letter-spacing: 0.08em; }
    .copy-btn {
      align-self: flex-end;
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
  </style>
</head>
<body>
  <button id="done-btn" onclick="window.parent.postMessage('dissolve','*')">✕ Done</button>
  <h1>Text Tools</h1>

  <div class="main">
    <textarea id="inputText" placeholder="Type or paste your text here...">${safeText}</textarea>

    <div class="ops-grid">
      <button class="op-btn" data-op="wordcount">Word Count</button>
      <button class="op-btn" data-op="charcount">Char Count</button>
      <button class="op-btn" data-op="uppercase">Uppercase</button>
      <button class="op-btn" data-op="lowercase">Lowercase</button>
      <button class="op-btn" data-op="titlecase">Title Case</button>
      <button class="op-btn" data-op="reverse">Reverse</button>
      <button class="op-btn" data-op="removeduplicates">Remove Duplicates</button>
      <button class="op-btn" data-op="sortlines">Sort Lines</button>
      <button class="op-btn" data-op="slugify">Slug-ify</button>
    </div>

    <div class="results" id="results">
      <span class="results-label">Result</span>
      <span class="result-text" id="resultText">Select an operation above to see results.</span>
    </div>
  </div>

  <script>
    const inputText = document.getElementById('inputText');
    const resultText = document.getElementById('resultText');
    const resultsPanel = document.getElementById('results');

    function wordCount(t) { return t.trim() === '' ? 0 : t.trim().split(/\\s+/).length; }
    function charCount(t) { return t.length; }
    function toUppercase(t) { return t.toUpperCase(); }
    function toLowercase(t) { return t.toLowerCase(); }
    function toTitleCase(t) {
      return t.toLowerCase().replace(/\\b\\w/g, c => c.toUpperCase());
    }
    function reverseText(t) { return t.split('').reverse().join(''); }
    function removeDuplicates(t) {
      const lines = t.split('\\n');
      return [...new Set(lines)].join('\\n');
    }
    function sortLines(t) {
      return t.split('\\n').sort((a,b) => a.localeCompare(b)).join('\\n');
    }
    function slugify(t) {
      return t.toLowerCase()
        .replace(/[^a-z0-9\\s-]/g, '')
        .trim()
        .replace(/\\s+/g, '-')
        .replace(/-+/g, '-');
    }

    const OPS = {
      wordcount: t => ({ type: 'stats', stats: [
        { val: wordCount(t), lbl: 'Words' },
        { val: charCount(t), lbl: 'Characters' },
        { val: t.split('\\n').length, lbl: 'Lines' },
      ]}),
      charcount: t => ({ type: 'stats', stats: [
        { val: charCount(t), lbl: 'Characters' },
        { val: charCount(t.replace(/\\s/g,'')), lbl: 'No Spaces' },
        { val: wordCount(t), lbl: 'Words' },
      ]}),
      uppercase: t => ({ type: 'text', result: toUppercase(t) }),
      lowercase: t => ({ type: 'text', result: toLowercase(t) }),
      titlecase: t => ({ type: 'text', result: toTitleCase(t) }),
      reverse: t => ({ type: 'text', result: reverseText(t) }),
      removeduplicates: t => ({ type: 'text', result: removeDuplicates(t) }),
      sortlines: t => ({ type: 'text', result: sortLines(t) }),
      slugify: t => ({ type: 'text', result: slugify(t) }),
    };

    let lastOp = null;

    function runOp(op) {
      const text = inputText.value;
      lastOp = op;
      document.querySelectorAll('.op-btn').forEach(b => b.classList.toggle('active', b.dataset.op === op));

      const r = OPS[op](text);
      resultsPanel.innerHTML = '';
      const lbl = document.createElement('span');
      lbl.className = 'results-label';
      lbl.textContent = op.charAt(0).toUpperCase() + op.slice(1).replace(/([A-Z])/g,' $1');
      resultsPanel.appendChild(lbl);

      if (r.type === 'stats') {
        const row = document.createElement('div');
        row.className = 'stats-row';
        r.stats.forEach(s => {
          const item = document.createElement('div');
          item.className = 'stat-item';
          item.innerHTML = '<span class="stat-val">'+s.val.toLocaleString()+'</span><span class="stat-lbl">'+s.lbl+'</span>';
          row.appendChild(item);
        });
        resultsPanel.appendChild(row);
      } else {
        const rt = document.createElement('span');
        rt.className = 'result-text';
        rt.textContent = r.result;
        resultsPanel.appendChild(rt);

        const copyBtn = document.createElement('button');
        copyBtn.className = 'copy-btn';
        copyBtn.textContent = 'Copy';
        copyBtn.addEventListener('click', () => {
          navigator.clipboard.writeText(r.result).then(() => {
            copyBtn.textContent = 'Copied!';
            setTimeout(() => copyBtn.textContent = 'Copy', 1500);
          });
        });
        resultsPanel.appendChild(copyBtn);
      }
    }

    document.querySelectorAll('.op-btn').forEach(btn => {
      btn.addEventListener('click', () => runOp(btn.dataset.op));
    });

    inputText.addEventListener('input', () => {
      if (lastOp) runOp(lastOp);
    });

    const autoOp = '${autoOperation}'.toLowerCase().replace(/[^a-z]/g,'');
    if (autoOp && OPS[autoOp]) runOp(autoOp);
  </script>
</body>
</html>`;
}
