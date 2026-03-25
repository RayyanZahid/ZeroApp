export default function countdown(): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;
  display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;overflow:hidden}
.label{font-size:12px;color:rgba(255,255,255,.3);text-transform:uppercase;letter-spacing:3px;margin-bottom:32px}
.target-date{font-size:14px;color:rgba(255,255,255,.4);margin-bottom:40px}
.units{display:flex;gap:20px}
.unit{display:flex;flex-direction:column;align-items:center}
.val{font-size:64px;font-weight:200;font-variant-numeric:tabular-nums;
  font-family:'SF Mono',SFMono-Regular,Consolas,monospace;
  background:linear-gradient(180deg,#fafafa,rgba(255,255,255,.6));
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;line-height:1}
.name{font-size:11px;color:rgba(255,255,255,.3);text-transform:uppercase;letter-spacing:2px;margin-top:8px}
.sep{font-size:48px;font-weight:200;color:rgba(99,102,241,.4);margin-top:4px}
.done{font-size:48px;font-weight:700;color:#6366f1;text-align:center}
.bar{width:80%;max-width:400px;height:3px;background:rgba(255,255,255,.06);border-radius:2px;
  margin-top:40px;overflow:hidden}
.bar-fill{height:100%;background:linear-gradient(90deg,#6366f1,#a855f7);border-radius:2px;
  transition:width 1s linear}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="label">Countdown</div>
<div class="target-date" id="targetLabel"></div>
<div id="display"></div>
<div class="bar"><div class="bar-fill" id="bar"></div></div>
<script>
const ctx = window.__ZERO_CONTEXT__ || {};
const targetStr = (ctx.data && ctx.data.target) || new Date(Date.now() + 86400000).toISOString();
const target = new Date(targetStr).getTime();
const created = Date.now();
const totalSpan = target - created;

document.getElementById('targetLabel').textContent =
  new Intl.DateTimeFormat('en-US', {dateStyle:'full', timeStyle:'short'}).format(new Date(target));

function update() {
  const now = Date.now();
  const diff = target - now;
  const el = document.getElementById('display');
  const bar = document.getElementById('bar');

  if (diff <= 0) {
    el.innerHTML = '<div class="done">Time\\'s Up!</div>';
    bar.style.width = '100%';
    window.parent.postMessage({type:'context', data:{complete: true}}, '*');
    return;
  }

  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);

  let html = '<div class="units">';
  if (d > 0) html += '<div class="unit"><div class="val">'+String(d).padStart(2,'0')+'</div><div class="name">Days</div></div><div class="sep">:</div>';
  html += '<div class="unit"><div class="val">'+String(h).padStart(2,'0')+'</div><div class="name">Hours</div></div>';
  html += '<div class="sep">:</div>';
  html += '<div class="unit"><div class="val">'+String(m).padStart(2,'0')+'</div><div class="name">Min</div></div>';
  html += '<div class="sep">:</div>';
  html += '<div class="unit"><div class="val">'+String(s).padStart(2,'0')+'</div><div class="name">Sec</div></div>';
  html += '</div>';
  el.innerHTML = html;

  if (totalSpan > 0) {
    const pct = Math.min(100, ((totalSpan - diff) / totalSpan) * 100);
    bar.style.width = pct + '%';
  }

  window.parent.postMessage({type:'context', data:{remaining: diff, days:d, hours:h, minutes:m, seconds:s}}, '*');
}
update();
setInterval(update, 1000);
</script></body></html>`;
}
