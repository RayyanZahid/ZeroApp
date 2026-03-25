export default function dice(): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;
  display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;overflow:hidden}
.dice{width:160px;height:160px;background:#18181b;border:2px solid rgba(99,102,241,.4);
  border-radius:24px;display:flex;align-items:center;justify-content:center;
  font-size:72px;font-weight:700;cursor:pointer;transition:transform .1s;user-select:none;
  box-shadow:0 0 40px rgba(99,102,241,.15)}
.dice:hover{border-color:#6366f1}
.dice:active{transform:scale(.95)}
.dice.rolling{animation:roll .5s ease-out}
@keyframes roll{
  0%{transform:rotate(0deg) scale(1)}
  25%{transform:rotate(90deg) scale(.85)}
  50%{transform:rotate(180deg) scale(1.05)}
  75%{transform:rotate(270deg) scale(.9)}
  100%{transform:rotate(360deg) scale(1)}
}
.label{margin-top:24px;color:rgba(255,255,255,.4);font-size:14px}
.sides{margin-top:12px;color:rgba(255,255,255,.3);font-size:12px}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="dice" id="dice" onclick="roll()">?</div>
<div class="label">Tap to roll</div>
<div class="sides" id="sidesLabel"></div>
<script>
const ctx = window.__ZERO_CONTEXT__ || {};
const sides = (ctx.data && ctx.data.sides) || 6;
document.getElementById('sidesLabel').textContent = 'd' + sides;

function roll() {
  const el = document.getElementById('dice');
  el.classList.remove('rolling');
  void el.offsetWidth;
  el.classList.add('rolling');
  let flicker = 0;
  const iv = setInterval(() => {
    el.textContent = Math.floor(Math.random() * sides) + 1;
    flicker++;
    if (flicker > 8) {
      clearInterval(iv);
      const result = Math.floor(Math.random() * sides) + 1;
      el.textContent = result;
      window.parent.postMessage({type:'context', data:{result}}, '*');
    }
  }, 60);
}
</script></body></html>`;
}
