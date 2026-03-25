export function notesSkeleton(params: { title?: string }): string {
  const { title = 'Notes' } = params;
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
    min-height: 100vh; display: flex; flex-direction: column;
  }
  .header {
    padding: 16px 24px; display: flex; align-items: center; gap: 12px;
    border-bottom: 1px solid rgba(255,255,255,0.06);
  }
  .header h1 { font-size: 1.1rem; font-weight: 600; flex: 1; color: rgba(250,250,250,0.8); }
  .saved { font-size: 11px; color: rgba(99,102,241,0.7); opacity: 0; transition: opacity 0.3s; }
  .saved.show { opacity: 1; }
  .editor {
    flex: 1; padding: 24px; background: transparent; border: none; outline: none;
    color: #fafafa; font-family: inherit; font-size: 15px; line-height: 1.7;
    resize: none; width: 100%;
  }
  .editor::placeholder { color: rgba(255,255,255,0.2); }
  .status {
    padding: 8px 24px; font-size: 11px; color: rgba(255,255,255,0.25);
    border-top: 1px solid rgba(255,255,255,0.06); display: flex; gap: 16px;
  }
  button.done-btn {
    position: fixed; top: 12px; right: 12px;
    background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12);
    color: rgba(255,255,255,.4); padding: 5px 12px; border-radius: 6px;
    font-size: 12px; cursor: pointer; z-index: 9999;
  }
</style>
</head>
<body>
<button class="done-btn" onclick="window.parent.postMessage({type:'dissolve'},'*')">Done</button>
<div class="header">
  <h1>${title}</h1>
  <span class="saved" id="savedIndicator">Saved</span>
</div>
<textarea class="editor" id="editor" placeholder="Start typing..." autofocus></textarea>
<div class="status">
  <span id="wordCount">0 words</span>
  <span id="charCount">0 characters</span>
</div>
<script>
  const editor = document.getElementById('editor');
  const saved = document.getElementById('savedIndicator');
  const wordCountEl = document.getElementById('wordCount');
  const charCountEl = document.getElementById('charCount');
  let saveTimeout = null;

  const ctx = window.__ZERO_CONTEXT__;
  if (ctx && ctx.text) editor.value = ctx.text;

  function updateStats() {
    const text = editor.value;
    const words = text.trim() ? text.trim().split(/\\s+/).length : 0;
    wordCountEl.textContent = words + ' word' + (words !== 1 ? 's' : '');
    charCountEl.textContent = text.length + ' character' + (text.length !== 1 ? 's' : '');
  }

  function saveContext() {
    window.parent.postMessage({ type: 'context', data: { text: editor.value } }, '*');
    saved.classList.add('show');
    setTimeout(() => saved.classList.remove('show'), 1500);
  }

  editor.addEventListener('input', () => {
    updateStats();
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(saveContext, 800);
  });

  editor.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault(); saveContext();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
      e.preventDefault();
      const start = editor.selectionStart, end = editor.selectionEnd;
      const sel = editor.value.substring(start, end);
      if (sel) { document.execCommand('insertText', false, '**' + sel + '**'); }
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'i') {
      e.preventDefault();
      const start = editor.selectionStart, end = editor.selectionEnd;
      const sel = editor.value.substring(start, end);
      if (sel) { document.execCommand('insertText', false, '*' + sel + '*'); }
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      document.execCommand('insertText', false, '  ');
    }
  });

  updateStats();
</script>
</body>
</html>`;
}
