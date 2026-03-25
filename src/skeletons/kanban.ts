export function kanbanSkeleton(params: { title?: string }): string {
  const { title = 'Kanban Board' } = params;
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
    min-height: 100vh; padding: 60px 20px 20px;
  }
  button.done-btn {
    position: fixed; top: 12px; right: 12px;
    background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12);
    color: rgba(255,255,255,.4); padding: 5px 12px; border-radius: 6px;
    font-size: 12px; cursor: pointer; z-index: 9999;
  }
  h1 { font-size: 1.2rem; font-weight: 700; margin-bottom: 20px; text-align: center; }
  .board { display: flex; gap: 14px; overflow-x: auto; height: calc(100vh - 120px); }
  .column {
    flex: 1; min-width: 220px; background: rgba(255,255,255,0.03);
    border: 1px solid rgba(255,255,255,0.06); border-radius: 14px;
    display: flex; flex-direction: column; overflow: hidden;
  }
  .col-header {
    padding: 14px 16px 10px; font-size: 12px; font-weight: 700;
    text-transform: uppercase; letter-spacing: 0.08em;
    color: rgba(255,255,255,0.5); display: flex; align-items: center; justify-content: space-between;
  }
  .col-header .cnt {
    background: rgba(255,255,255,0.08); padding: 2px 8px; border-radius: 10px; font-size: 11px;
  }
  .cards { flex: 1; padding: 8px 10px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
  .card {
    background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
    border-radius: 10px; padding: 12px; cursor: grab; transition: all 0.15s;
    position: relative;
  }
  .card:hover { background: rgba(255,255,255,0.08); }
  .card.dragging { opacity: 0.4; }
  .card .card-text { font-size: 13px; line-height: 1.5; margin-bottom: 8px; }
  .card .card-actions { display: flex; gap: 4px; }
  .card .card-actions button {
    background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08);
    color: rgba(255,255,255,0.4); padding: 3px 8px; border-radius: 6px; font-size: 10px; cursor: pointer; font-family: inherit;
  }
  .card .card-actions button:hover { background: rgba(99,102,241,0.2); color: #a5b4fc; }
  .card .card-actions .del:hover { background: rgba(239,68,68,0.2); color: #fca5a5; }
  .add-area { padding: 8px 10px 12px; }
  .add-area input {
    width: 100%; background: rgba(255,255,255,0.04); border: 1px dashed rgba(255,255,255,0.1);
    color: #fafafa; padding: 8px 12px; border-radius: 8px; font-size: 12px;
    font-family: inherit; outline: none;
  }
  .add-area input:focus { border-color: #6366f1; border-style: solid; }
  .add-area input::placeholder { color: rgba(255,255,255,0.15); }
  .drop-zone { min-height: 40px; border: 2px dashed transparent; border-radius: 8px; transition: all 0.2s; }
  .drop-zone.over { border-color: #6366f1; background: rgba(99,102,241,0.05); }
</style>
</head>
<body>
<button class="done-btn" onclick="window.parent.postMessage({type:'dissolve'},'*')">Done</button>
<h1>${title}</h1>
<div class="board" id="board"></div>
<script>
  const COLS = ['todo', 'progress', 'done'];
  const LABELS = { todo: 'To Do', progress: 'In Progress', done: 'Done' };
  let columns = { todo: [], progress: [], done: [] };
  let dragCard = null;

  const ctx = window.__ZERO_CONTEXT__;
  if (ctx && ctx.data && ctx.data.columns) {
    columns = { ...columns, ...ctx.data.columns };
  }

  function sync() {
    window.parent.postMessage({ type: 'context', data: { data: { columns } } }, '*');
  }

  function addCard(col) {
    const inp = document.getElementById('input-' + col);
    const text = inp.value.trim();
    if (!text) return;
    columns[col].push({ id: Date.now(), text });
    inp.value = '';
    render(); sync();
  }

  function moveCard(id, fromCol, toCol) {
    const idx = columns[fromCol].findIndex(c => c.id === id);
    if (idx === -1) return;
    const [card] = columns[fromCol].splice(idx, 1);
    columns[toCol].push(card);
    render(); sync();
  }

  function deleteCard(id, col) {
    columns[col] = columns[col].filter(c => c.id !== id);
    render(); sync();
  }

  function render() {
    const board = document.getElementById('board');
    board.innerHTML = COLS.map(col => \`
      <div class="column">
        <div class="col-header">
          <span>\${LABELS[col]}</span>
          <span class="cnt">\${columns[col].length}</span>
        </div>
        <div class="cards" id="cards-\${col}"
          ondragover="event.preventDefault(); this.classList.add('drop-zone','over')"
          ondragleave="this.classList.remove('drop-zone','over')"
          ondrop="handleDrop(event, '\${col}'); this.classList.remove('drop-zone','over')">
          \${columns[col].map(card => \`
            <div class="card" draggable="true"
              ondragstart="dragCard={id:\${card.id},col:'\${col}'};this.classList.add('dragging')"
              ondragend="dragCard=null;this.classList.remove('dragging')">
              <div class="card-text">\${card.text.replace(/</g,'&lt;')}</div>
              <div class="card-actions">
                \${col !== 'todo' ? '<button onclick="moveCard('+card.id+',\\''+col+'\\',\\''+COLS[COLS.indexOf(col)-1]+'\\')">&#8592;</button>' : ''}
                \${col !== 'done' ? '<button onclick="moveCard('+card.id+',\\''+col+'\\',\\''+COLS[COLS.indexOf(col)+1]+'\\')">&#8594;</button>' : ''}
                <button class="del" onclick="deleteCard(\${card.id},'\${col}')">\\u00d7</button>
              </div>
            </div>
          \`).join('')}
        </div>
        <div class="add-area">
          <input id="input-\${col}" placeholder="Add card..." onkeydown="if(event.key==='Enter')addCard('\${col}')" />
        </div>
      </div>
    \`).join('');
  }

  function handleDrop(e, toCol) {
    e.preventDefault();
    if (dragCard && dragCard.col !== toCol) {
      moveCard(dragCard.id, dragCard.col, toCol);
      dragCard = null;
    }
  }

  render();
</script>
</body>
</html>`;
}
