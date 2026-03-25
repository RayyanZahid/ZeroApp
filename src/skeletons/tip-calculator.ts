export function tipCalculatorSkeleton(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Tip Calculator</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2rem}
  .card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:2rem;width:100%;max-width:380px;display:flex;flex-direction:column;gap:1.2rem}
  h1{font-size:1.3rem;font-weight:700;text-align:center}
  .field label{font-size:.8rem;color:rgba(255,255,255,.4);text-transform:uppercase;letter-spacing:.1em;display:block;margin-bottom:4px}
  .field input{width:100%;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:10px 12px;color:#fafafa;font-size:1rem;font-family:inherit;outline:none}
  .field input:focus{border-color:#6366f1}
  .quick{display:flex;gap:8px}
  .quick button{flex:1;padding:8px;background:rgba(99,102,241,.1);border:1px solid rgba(99,102,241,.25);color:#6366f1;border-radius:8px;cursor:pointer;font-weight:600;font-size:13px;font-family:inherit;transition:all .2s}
  .quick button.active,.quick button:hover{background:#6366f1;color:#fff;border-color:#6366f1}
  .results{display:grid;grid-template-columns:1fr 1fr;gap:.8rem;margin-top:.5rem}
  .res-box{background:rgba(99,102,241,.06);border-radius:10px;padding:1rem;text-align:center}
  .res-box .val{font-size:1.6rem;font-weight:700;color:#6366f1;font-variant-numeric:tabular-nums}
  .res-box .lbl{font-size:.75rem;color:rgba(255,255,255,.4);margin-top:4px;text-transform:uppercase;letter-spacing:.08em}
</style>
</head>
<body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="card">
  <h1>Tip Calculator</h1>
  <div class="field"><label>Bill Amount ($)</label><input type="number" id="bill" oninput="calc()" placeholder="0.00" step="0.01"></div>
  <div><label style="font-size:.8rem;color:rgba(255,255,255,.4);text-transform:uppercase;letter-spacing:.1em;display:block;margin-bottom:6px">Tip %</label>
    <div class="quick" id="quickBtns"><button onclick="setTip(15)">15%</button><button onclick="setTip(18)">18%</button><button class="active" onclick="setTip(20)">20%</button><button onclick="setTip(25)">25%</button></div>
    <input type="number" id="tipPct" value="20" oninput="calc(true)" style="margin-top:8px;width:100%;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:10px 12px;color:#fafafa;font-size:1rem;font-family:inherit;outline:none">
  </div>
  <div class="field"><label>People</label><input type="number" id="people" value="1" min="1" oninput="calc()"></div>
  <div class="results">
    <div class="res-box"><div class="val" id="tipPP">$0.00</div><div class="lbl">Tip / Person</div></div>
    <div class="res-box"><div class="val" id="totalPP">$0.00</div><div class="lbl">Total / Person</div></div>
    <div class="res-box"><div class="val" id="tipTotal">$0.00</div><div class="lbl">Total Tip</div></div>
    <div class="res-box"><div class="val" id="grandTotal">$0.00</div><div class="lbl">Grand Total</div></div>
  </div>
</div>
<script>
  let tipVal=20;
  function setTip(v){tipVal=v;document.getElementById('tipPct').value=v;document.querySelectorAll('.quick button').forEach(b=>b.classList.toggle('active',parseInt(b.textContent)===v));calc();}
  function calc(fromInput){
    if(fromInput){tipVal=parseFloat(document.getElementById('tipPct').value)||0;document.querySelectorAll('.quick button').forEach(b=>b.classList.toggle('active',parseInt(b.textContent)===tipVal));}
    const bill=parseFloat(document.getElementById('bill').value)||0;
    const ppl=Math.max(1,parseInt(document.getElementById('people').value)||1);
    const tip=bill*tipVal/100;
    const total=bill+tip;
    const f=n=>'$'+n.toFixed(2);
    document.getElementById('tipPP').textContent=f(tip/ppl);
    document.getElementById('totalPP').textContent=f(total/ppl);
    document.getElementById('tipTotal').textContent=f(tip);
    document.getElementById('grandTotal').textContent=f(total);
  }
  calc();
</script>
</body>
</html>`;
}
