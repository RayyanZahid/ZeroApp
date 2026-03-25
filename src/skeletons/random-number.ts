export default function randomNumber(): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;
  display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;overflow:hidden}
.number{font-size:96px;font-weight:800;background:linear-gradient(135deg,#6366f1,#a855f7);
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;min-height:120px;
  display:flex;align-items:center;transition:transform .2s}
.number.pop{animation:pop .3s ease-out}
@keyframes pop{0%{transform:scale(1.3)}100%{transform:scale(1)}}
.range{color:rgba(255,255,255,.35);font-size:14px;margin-top:8px;margin-bottom:32px}
.btn{background:rgba(99,102,241,.15);border:1px solid rgba(99,102,241,.3);color:#6366f1;
  padding:12px 32px;border-radius:10px;font-size:16px;font-weight:600;cursor:pointer;
  transition:all .15s}
.btn:hover{background:rgba(99,102,241,.25);border-color:#6366f1}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="number" id="num">?</div>
<div class="range" id="range"></div>
<button class="btn" onclick="generate()">Generate</button>
<script>
const ctx = window.__ZERO_CONTEXT__ || {};
const min = (ctx.data && ctx.data.min) || 1;
const max = (ctx.data && ctx.data.max) || 100;
document.getElementById('range').textContent = min + ' - ' + max;

function generate() {
  const el = document.getElementById('num');
  el.classList.remove('pop');
  void el.offsetWidth;
  const result = Math.floor(Math.random() * (max - min + 1)) + min;
  el.textContent = result;
  el.classList.add('pop');
  window.parent.postMessage({type:'context', data:{result}}, '*');
}
generate();
</script></body></html>`;
}
