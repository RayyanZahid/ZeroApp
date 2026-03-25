export function todoSkeleton(params: { title?: string }): string {
  const { title = 'To Do' } = params;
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
    min-height: 100vh; padding: 60px 24px 24px;
    display: flex; flex-direction: column; align-items: center;
  }
  button.done-btn {
    position: fixed; top: 12px; right: 12px;
    background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12);
    color: rgba(255,255,255,.4); padding: 5px 12px; border-radius: 6px;
    font-size: 12px; cursor: pointer; z-index: 9999;
  }
  .container { width: 100%; max-width: 480px; }
  h1 { font-size: 1.4rem; font-weight: 700; margin-bottom: 20px; }
  .add-row {
    display: flex; gap: 8px; margin-bottom: 24px;
  }
  .add-row input {
    flex: 1; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
    color: #fafafa; padding: 10px 14px; border-radius: 10px; font-size: 14px;
    font-family: inherit; outline: none;
  }
  .add-row input:focus { border-color: #6366f1; }
  .add-row input::placeholder { color: rgba(255,255,255,0.2); }
  .add-row button {
    background: #6366f1; border: none; color: #fff; padding: 10px 18px;
    border-radius: 10px; font-size: 14px; font-weight: 600; cursor: pointer;
    font-family: inherit; white-space: nowrap;
  }
  .add-row button:hover { background: #5254cc; }
  .list { display: flex; flex-direction: column; gap: 6px; }
  .item {
    display: flex; align-items: center; gap: 12px; padding: 12px 14px;
    background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);
    border-radius: 10px; transition: all 0.2s;
  }
  .item:hover { background: rgba(255,255,255,0.05); }
  .item.checked .text { text-decoration: line-through; opacity: 0.4; }
  .checkbox {
    width: 20px; height: 20px; border-radius: 6px; border: 2px solid rgba(255,255,255,0.2);
    cursor: pointer; display: flex; align-items: center; justify-content: center;
    flex-shrink: 0; transition: all 0.2s;
  }
  .checkbox.on { background: #6366f1; border-color: #6366f1; }
  .checkbox.on::after { content: '\\2713'; color: #fff; font-size: 12px; font-weight: 700; }
  .text { flex: 1; font-size: 14px; line-height: 1.4; }
  .del-btn {
    background: none; border: none; color: rgba(255,255,255,0.15); cursor: pointer;
    font-size: 16px; padding: 4px; transition: color 0.2s;
  }
  .del-btn:hover { color: #ef4444; }
  .empty { text-align: center; color: rgba(255,255,255,0.2); padding: 40px; font-size: 14px; }
  .count { margin-top: 16px; font-size: 12px; color: rgba(255,255,255,0.25); text-align: center; }
</style>
</head>
<body>
<button class="done-btn" onclick="window.parent.postMessage({type:'dissolve'},'*')">Done</button>
<div class="container">
  <h1>${title}</h1>
  <div class="add-row">
    <input type="text" id="input" placeholder="Add a task..." />
    <button onclick="addItem()">Add</button>
  </div>
  <div class="list" id="list"></div>
  <div class="count" id="count"></div>
</div>
<script>
  let items = [];
  const ctx = window.__ZERO_CONTEXT__;
  if (ctx && ctx.data && ctx.data.items) items = ctx.data.items;

  const input = document.getElementById('input');
  const listEl = document.getElementById('list');
  const countEl = document.getElementById('count');

  input.addEventListener('keydown', e => { if (e.key === 'Enter') addItem(); });

  function addItem() {
    const text = input.value.trim();
    if (!text) return;
    items.push({ text, done: false, id: Date.now() });
    input.value = '';
    render(); sync();
  }

  function toggle(id) {
    const item = items.find(i => i.id === id);
    if (item) item.done = !item.done;
    render(); sync();
  }

  function remove(id) {
    items = items.filter(i => i.id !== id);
    render(); sync();
  }

  function sync() {
    window.parent.postMessage({ type: 'context', data: { data: { items } } }, '*');
  }

  function render() {
    if (items.length === 0) {
      listEl.innerHTML = '<div class="empty">No tasks yet</div>';
      countEl.textContent = '';
      return;
    }
    const done = items.filter(i => i.done).length;
    countEl.textContent = done + ' of ' + items.length + ' completed';
    listEl.innerHTML = items.map(i => \`
      <div class="item \${i.done ? 'checked' : ''}">
        <div class="checkbox \${i.done ? 'on' : ''}" onclick="toggle(\${i.id})"></div>
        <span class="text">\${i.text.replace(/</g,'&lt;')}</span>
        <button class="del-btn" onclick="remove(\${i.id})">\\u00d7</button>
      </div>
    \`).join('');
  }

  render();
</script>
</body>
</html>`;
}
