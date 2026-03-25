export default function coinFlip(): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;
  display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;overflow:hidden}
.coin-wrap{perspective:600px;cursor:pointer}
.coin{width:160px;height:160px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  font-size:20px;font-weight:700;text-transform:uppercase;letter-spacing:2px;
  background:linear-gradient(145deg,#6366f1,#4f46e5);
  box-shadow:0 0 50px rgba(99,102,241,.3);transition:transform .1s;user-select:none}
.coin:active{transform:scale(.95)}
.coin.flipping{animation:flip .8s ease-out}
@keyframes flip{
  0%{transform:rotateX(0)}
  50%{transform:rotateX(900deg) scale(.8)}
  100%{transform:rotateX(1800deg) scale(1)}
}
.coin.tails{background:linear-gradient(145deg,#a855f7,#7c3aed)}
.result{margin-top:28px;font-size:40px;font-weight:700;min-height:48px}
.label{margin-top:12px;color:rgba(255,255,255,.4);font-size:14px}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="coin-wrap" onclick="flip()">
  <div class="coin" id="coin">FLIP</div>
</div>
<div class="result" id="result"></div>
<div class="label">Tap the coin</div>
<script>
function flip() {
  const coin = document.getElementById('coin');
  const res = document.getElementById('result');
  coin.classList.remove('flipping','tails');
  void coin.offsetWidth;
  coin.classList.add('flipping');
  coin.textContent = '...';
  setTimeout(() => {
    const heads = Math.random() < 0.5;
    const side = heads ? 'Heads' : 'Tails';
    coin.textContent = heads ? 'H' : 'T';
    if (!heads) coin.classList.add('tails');
    res.textContent = side;
    window.parent.postMessage({type:'context', data:{result: side.toLowerCase()}}, '*');
  }, 800);
}
</script></body></html>`;
}
