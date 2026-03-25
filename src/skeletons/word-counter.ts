export function wordCounterSkeleton(params: { title?: string }): string {
  const { title = 'Word Counter' } = params;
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
    min-height: 100vh; display: flex; flex-direction: column; align-items: center;
    padding: 60px 24px 24px;
  }
  button.done-btn {
    position: fixed; top: 12px; right: 12px;
    background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12);
    color: rgba(255,255,255,.4); padding: 5px 12px; border-radius: 6px;
    font-size: 12px; cursor: pointer; z-index: 9999;
  }
  .container { width: 100%; max-width: 640px; }
  h1 { font-size: 1.3rem; font-weight: 700; margin-bottom: 20px; }
  .stats {
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px;
  }
  .stat {
    background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);
    border-radius: 12px; padding: 16px; text-align: center;
  }
  .stat .val { font-size: 2rem; font-weight: 700; color: #6366f1; font-variant-numeric: tabular-nums; }
  .stat .lbl { font-size: 11px; color: rgba(255,255,255,0.35); text-transform: uppercase; letter-spacing: 0.06em; margin-top: 4px; }
  textarea {
    width: 100%; height: 280px; background: rgba(255,255,255,0.03);
    border: 1px solid rgba(255,255,255,0.08); border-radius: 12px;
    color: #fafafa; padding: 16px; font-size: 14px; line-height: 1.7;
    font-family: inherit; resize: vertical; outline: none;
  }
  textarea:focus { border-color: #6366f1; }
  textarea::placeholder { color: rgba(255,255,255,0.15); }
</style>
</head>
<body>
<button class="done-btn" onclick="window.parent.postMessage({type:'dissolve'},'*')">Done</button>
<div class="container">
  <h1>${title}</h1>
  <div class="stats">
    <div class="stat"><div class="val" id="words">0</div><div class="lbl">Words</div></div>
    <div class="stat"><div class="val" id="chars">0</div><div class="lbl">Characters</div></div>
    <div class="stat"><div class="val" id="sentences">0</div><div class="lbl">Sentences</div></div>
    <div class="stat"><div class="val" id="time">0m</div><div class="lbl">Read Time</div></div>
  </div>
  <textarea id="editor" placeholder="Paste or type your text here..."></textarea>
</div>
<script>
  const editor = document.getElementById('editor');
  const ctx = window.__ZERO_CONTEXT__;
  if (ctx && ctx.text) editor.value = ctx.text;

  function update() {
    const text = editor.value;
    const trimmed = text.trim();
    const wordCount = trimmed ? trimmed.split(/\\s+/).length : 0;
    const charCount = text.length;
    const sentenceCount = trimmed ? (trimmed.match(/[.!?]+(?=\\s|$)/g) || []).length || (trimmed.length > 0 ? 1 : 0) : 0;
    const minutes = Math.ceil(wordCount / 200);

    document.getElementById('words').textContent = wordCount;
    document.getElementById('chars').textContent = charCount;
    document.getElementById('sentences').textContent = sentenceCount;
    document.getElementById('time').textContent = minutes < 1 ? '<1m' : minutes + 'm';

    window.parent.postMessage({ type: 'context', data: { text } }, '*');
  }

  editor.addEventListener('input', update);
  update();
</script>
</body>
</html>`;
}
