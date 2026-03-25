export default function emojiPicker(): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;
  padding:48px 16px 16px;overflow-y:auto;height:100vh}
.search{width:100%;padding:10px 14px;background:#18181b;border:1px solid rgba(255,255,255,.1);
  border-radius:10px;color:#fafafa;font-size:15px;outline:none;margin-bottom:12px;
  font-family:system-ui}
.search:focus{border-color:#6366f1}
.cats{display:flex;gap:4px;margin-bottom:12px;flex-wrap:wrap}
.cat{padding:5px 10px;border-radius:6px;font-size:11px;cursor:pointer;
  background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);color:rgba(255,255,255,.5);
  transition:all .15s}
.cat.active,.cat:hover{background:rgba(99,102,241,.15);border-color:rgba(99,102,241,.3);color:#6366f1}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:4px}
.e{width:44px;height:44px;display:flex;align-items:center;justify-content:center;
  font-size:24px;border-radius:8px;cursor:pointer;transition:all .1s;border:none;background:none}
.e:hover{background:rgba(99,102,241,.15);transform:scale(1.2)}
.toast{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);
  background:#6366f1;padding:8px 20px;border-radius:8px;font-size:13px;font-weight:600;
  opacity:0;transition:opacity .2s;pointer-events:none}
.toast.show{opacity:1}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<input class="search" id="search" placeholder="Search emoji..." oninput="filter()">
<div class="cats" id="cats"></div>
<div class="grid" id="grid"></div>
<div class="toast" id="toast">Copied!</div>
<script>
const DATA = {
  'Smileys':['😀','😁','😂','🤣','😃','😄','😅','😆','😉','😊','😋','😎','🥰','😍','😘','😗','😙','😚','🙂','🤗','🤔','😐','😑','😶','🙄','😏','😣','😥','😮','🤐','😯','😪','😫','😴','😌','😛','😜','😝','🤤','😒','😓','😔','😕','🙃','🤑','😲','🤯','😬','😵','🥳'],
  'Hands':['👍','👎','👊','✊','🤛','🤜','👏','🙌','👐','🤲','🤝','🙏','✌️','🤞','🤟','🤘','👌','🤌','🤏','👈','👉','👆','👇','☝️','✋','🤚','🖐️','🖖','👋','🤙','💪'],
  'Hearts':['❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗','💖','💘','💝','💟'],
  'Animals':['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐔','🐧','🐦','🦆','🦅','🦉','🐴','🦄','🐝','🐛','🦋','🐌','🐞'],
  'Food':['🍎','🍐','🍊','🍋','🍌','🍉','🍇','🍓','🫐','🍈','🍒','🍑','🥭','🍍','🥥','🥝','🍅','🥑','🍕','🍔','🍟','🌭','🍿','🧁','🍰','🎂','🍩','🍪'],
  'Travel':['🚗','🚕','🚌','🚎','🏎️','🚓','🚑','🚒','✈️','🚀','🛸','🚁','⛵','🚢','🏠','🏢','🏖️','🏔️','⛰️','🌋','🗽','🗼','🎡'],
  'Objects':['⌚','📱','💻','⌨️','🖥️','🖨️','💡','🔦','🕯️','📷','🎥','📺','📻','⏰','🔑','🗝️','🔨','🪓','⚙️','💎','🔔','📌','📎','✂️','📝']
};
let current = 'Smileys';
const catsEl = document.getElementById('cats');
const gridEl = document.getElementById('grid');

Object.keys(DATA).forEach(cat => {
  const b = document.createElement('div');
  b.className = 'cat' + (cat === current ? ' active' : '');
  b.textContent = cat;
  b.onclick = () => { current = cat; render(); document.getElementById('search').value = ''; };
  catsEl.appendChild(b);
});

function render(emojis) {
  const list = emojis || DATA[current];
  gridEl.innerHTML = '';
  document.querySelectorAll('.cat').forEach(c => c.classList.toggle('active', c.textContent === current));
  list.forEach(e => {
    const btn = document.createElement('button');
    btn.className = 'e'; btn.textContent = e;
    btn.onclick = () => pick(e);
    gridEl.appendChild(btn);
  });
}
function pick(emoji) {
  navigator.clipboard.writeText(emoji);
  window.parent.postMessage({type:'context', data:{text: emoji}}, '*');
  const t = document.getElementById('toast');
  t.textContent = emoji + ' Copied!';
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 1000);
}
function filter() {
  const q = document.getElementById('search').value.toLowerCase();
  if (!q) { render(); return; }
  const all = Object.values(DATA).flat();
  render(all);
}
render();
</script></body></html>`;
}
