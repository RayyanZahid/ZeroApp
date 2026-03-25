export function markdownSkeleton(params: { title?: string }): string {
  const { title = 'Markdown Editor' } = params;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #0a0a0a; color: #fafafa;
    font-family: system-ui, -apple-system, sans-serif;
    height: 100vh; display: flex; flex-direction: column; overflow: hidden;
  }
  button.done-btn {
    position: fixed; top: 12px; right: 12px;
    background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12);
    color: rgba(255,255,255,.4); padding: 5px 12px; border-radius: 6px;
    font-size: 12px; cursor: pointer; z-index: 9999;
  }
  .toolbar {
    padding: 10px 16px; display: flex; align-items: center; gap: 8px;
    border-bottom: 1px solid rgba(255,255,255,0.06);
  }
  .toolbar h1 { font-size: 1rem; font-weight: 600; flex: 1; color: rgba(255,255,255,0.7); }
  .toolbar button {
    background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08);
    color: rgba(255,255,255,0.5); padding: 4px 10px; border-radius: 6px;
    font-size: 12px; cursor: pointer; font-family: inherit;
  }
  .toolbar button:hover { background: rgba(99,102,241,0.2); color: #a5b4fc; }
  .split { display: flex; flex: 1; overflow: hidden; }
  .edit-pane {
    flex: 1; display: flex; flex-direction: column;
    border-right: 1px solid rgba(255,255,255,0.06);
  }
  .edit-pane textarea {
    flex: 1; background: transparent; border: none; outline: none;
    color: #fafafa; padding: 20px; font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
    font-size: 13px; line-height: 1.7; resize: none; tab-size: 2;
  }
  .edit-pane textarea::placeholder { color: rgba(255,255,255,0.15); }
  .preview-pane {
    flex: 1; overflow-y: auto; padding: 20px;
    background: rgba(255,255,255,0.01);
  }
  .preview-pane h1 { font-size: 1.8em; margin: 0.6em 0 0.3em; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 0.3em; }
  .preview-pane h2 { font-size: 1.4em; margin: 0.5em 0 0.3em; }
  .preview-pane h3 { font-size: 1.15em; margin: 0.5em 0 0.2em; }
  .preview-pane p { margin: 0.5em 0; line-height: 1.7; }
  .preview-pane strong { color: #a5b4fc; }
  .preview-pane code { background: rgba(99,102,241,0.12); padding: 2px 6px; border-radius: 4px; font-size: 0.9em; }
  .preview-pane pre { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 14px; overflow-x: auto; margin: 0.8em 0; }
  .preview-pane pre code { background: none; padding: 0; }
  .preview-pane a { color: #6366f1; text-decoration: none; }
  .preview-pane a:hover { text-decoration: underline; }
  .preview-pane ul, .preview-pane ol { margin: 0.5em 0; padding-left: 1.5em; }
  .preview-pane li { margin: 0.25em 0; line-height: 1.6; }
  .preview-pane blockquote { border-left: 3px solid #6366f1; padding-left: 14px; color: rgba(255,255,255,0.5); margin: 0.5em 0; }
  .preview-pane hr { border: none; border-top: 1px solid rgba(255,255,255,0.08); margin: 1em 0; }
  .pane-label {
    padding: 6px 16px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em;
    color: rgba(255,255,255,0.2); border-bottom: 1px solid rgba(255,255,255,0.04);
  }
</style>
</head>
<body>
<button class="done-btn" onclick="window.parent.postMessage({type:'dissolve'},'*')">Done</button>
<div class="toolbar">
  <h1>${title}</h1>
  <button onclick="insert('**','**')">B</button>
  <button onclick="insert('*','*')"><i>I</i></button>
  <button onclick="insert('\\n- ','')">List</button>
  <button onclick="insert('\\n> ','')">Quote</button>
  <button onclick="insert('\`','\`')">Code</button>
</div>
<div class="split">
  <div class="edit-pane">
    <div class="pane-label">Markdown</div>
    <textarea id="editor" placeholder="Write markdown here..."></textarea>
  </div>
  <div class="preview-pane" id="preview">
    <div class="pane-label" style="padding:0 0 12px;border:none">Preview</div>
    <div id="previewContent"></div>
  </div>
</div>
<script>
  const editor = document.getElementById('editor');
  const preview = document.getElementById('previewContent');

  const ctx = window.__ZERO_CONTEXT__;
  if (ctx && ctx.text) editor.value = ctx.text;

  function insert(before, after) {
    const s = editor.selectionStart, e = editor.selectionEnd;
    const sel = editor.value.substring(s, e);
    const replacement = before + (sel || 'text') + after;
    editor.focus();
    document.execCommand('insertText', false, replacement);
    renderPreview();
  }

  function md(src) {
    let html = src;
    // Code blocks
    html = html.replace(/\\\`\\\`\\\`([\\\\s\\\\S]*?)\\\`\\\`\\\`/g, '<pre><code>$1</code></pre>');
    // Headers
    html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
    // HR
    html = html.replace(/^---$/gm, '<hr>');
    // Blockquote
    html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');
    // Bold and italic
    html = html.replace(/\\*\\*\\*(.+?)\\*\\*\\*/g, '<strong><em>$1</em></strong>');
    html = html.replace(/\\*\\*(.+?)\\*\\*/g, '<strong>$1</strong>');
    html = html.replace(/\\*(.+?)\\*/g, '<em>$1</em>');
    // Inline code
    html = html.replace(/\\\`([^\\\`]+)\\\`/g, '<code>$1</code>');
    // Links
    html = html.replace(/\\[([^\\]]+)\\]\\(([^)]+)\\)/g, '<a href="$2" target="_blank">$1</a>');
    // Unordered list
    html = html.replace(/^[*-] (.+)$/gm, '<li>$1</li>');
    html = html.replace(/((?:<li>.*<\\/li>\\n?)+)/g, '<ul>$1</ul>');
    // Ordered list
    html = html.replace(/^\\d+\\. (.+)$/gm, '<li>$1</li>');
    // Paragraphs
    html = html.replace(/^(?!<[hupblo]|<li|<hr|<pre|<block)(\\S.+)$/gm, '<p>$1</p>');
    return html;
  }

  function renderPreview() {
    preview.innerHTML = md(editor.value);
    window.parent.postMessage({ type: 'context', data: { text: editor.value } }, '*');
  }

  editor.addEventListener('input', renderPreview);
  editor.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); document.execCommand('insertText', false, '  '); }
  });
  renderPreview();
</script>
</body>
</html>`;
}
