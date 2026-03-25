export function mortgageSkeleton(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Mortgage Calculator</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2rem}
  .card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:2rem;width:100%;max-width:420px;display:flex;flex-direction:column;gap:1.2rem}
  h1{font-size:1.3rem;font-weight:700;text-align:center}
  .field label{font-size:.8rem;color:rgba(255,255,255,.4);text-transform:uppercase;letter-spacing:.1em;display:block;margin-bottom:4px}
  .field input{width:100%;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:10px 12px;color:#fafafa;font-size:1rem;font-family:inherit;outline:none}
  .field input:focus{border-color:#6366f1}
  .row{display:flex;gap:.8rem}
  .row .field{flex:1}
  .result{text-align:center;padding:1.2rem;border-radius:12px;background:rgba(99,102,241,.06);display:none;flex-direction:column;gap:.4rem}
  .monthly{font-size:2.6rem;font-weight:700;color:#6366f1;font-variant-numeric:tabular-nums}
  .monthly-lbl{font-size:.8rem;color:rgba(255,255,255,.4);text-transform:uppercase;letter-spacing:.1em}
  .breakdown{display:flex;justify-content:center;gap:2rem;margin-top:.6rem}
  .breakdown .item{text-align:center}
  .breakdown .val{font-size:1.1rem;font-weight:600;font-variant-numeric:tabular-nums}
  .breakdown .lbl{font-size:.7rem;color:rgba(255,255,255,.35);text-transform:uppercase;letter-spacing:.08em;margin-top:2px}
  .bar{display:flex;height:10px;border-radius:5px;overflow:hidden;margin-top:.8rem}
  .bar .principal{background:#6366f1}
  .bar .interest{background:#f59e0b}
  .legend{display:flex;justify-content:center;gap:1.2rem;font-size:.75rem;color:rgba(255,255,255,.5)}
  .legend span::before{content:'';display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px;vertical-align:middle}
  .legend .lp::before{background:#6366f1}
  .legend .li::before{background:#f59e0b}
</style>
</head>
<body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="card">
  <h1>Mortgage Calculator</h1>
  <div class="field"><label>Loan Amount ($)</label><input type="number" id="loan" oninput="calc()" placeholder="300000"></div>
  <div class="row">
    <div class="field"><label>Interest Rate (%)</label><input type="number" id="rate" oninput="calc()" step="0.01" placeholder="6.5"></div>
    <div class="field"><label>Term (years)</label><input type="number" id="term" oninput="calc()" placeholder="30"></div>
  </div>
  <div class="result" id="result">
    <div class="monthly-lbl">Monthly Payment</div>
    <div class="monthly" id="monthly">--</div>
    <div class="breakdown">
      <div class="item"><div class="val" id="totalPaid">--</div><div class="lbl">Total Paid</div></div>
      <div class="item"><div class="val" id="totalInt">--</div><div class="lbl">Total Interest</div></div>
    </div>
    <div class="bar"><div class="principal" id="pBar"></div><div class="interest" id="iBar"></div></div>
    <div class="legend"><span class="lp">Principal</span><span class="li">Interest</span></div>
  </div>
</div>
<script>
  function fmt(n){return '$'+n.toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:0});}
  function calc(){
    const P=parseFloat(document.getElementById('loan').value)||0;
    const r=(parseFloat(document.getElementById('rate').value)||0)/100/12;
    const n=(parseInt(document.getElementById('term').value)||0)*12;
    if(!P||!r||!n){document.getElementById('result').style.display='none';return;}
    const M=P*(r*Math.pow(1+r,n))/(Math.pow(1+r,n)-1);
    const total=M*n;const interest=total-P;
    document.getElementById('result').style.display='flex';
    document.getElementById('monthly').textContent=fmt(M);
    document.getElementById('totalPaid').textContent=fmt(total);
    document.getElementById('totalInt').textContent=fmt(interest);
    const pPct=(P/total*100).toFixed(1);
    document.getElementById('pBar').style.width=pPct+'%';
    document.getElementById('iBar').style.width=(100-parseFloat(pPct))+'%';
  }
</script>
</body>
</html>`;
}
