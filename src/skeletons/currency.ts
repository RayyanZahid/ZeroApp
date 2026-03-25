export function currencySkeleton(params: { from?: string; to?: string; amount?: number }): string {
  const { from = 'USD', to = 'EUR', amount = 1 } = params;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Currency Converter</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #0a0a0a;
    color: #fafafa;
    font-family: system-ui, -apple-system, sans-serif;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.5rem;
    padding: 20px;
  }
  h2 { font-size: 1.1rem; font-weight: 600; color: rgba(250,250,250,0.5); letter-spacing: 0.08em; text-transform: uppercase; }
  .card {
    background: #111;
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 20px;
    padding: 32px;
    width: 380px;
    box-shadow: 0 24px 64px rgba(0,0,0,0.5);
    display: flex;
    flex-direction: column;
    gap: 20px;
    animation: fadeIn 0.4s ease;
  }
  @keyframes fadeIn { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:none; } }
  .row {
    display: flex;
    gap: 10px;
    align-items: center;
  }
  .row input[type=number] {
    flex: 1;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.12);
    color: #fafafa;
    padding: 12px 16px;
    border-radius: 10px;
    font-size: 1.2rem;
    font-family: inherit;
    font-weight: 600;
    outline: none;
    transition: border-color 0.2s;
    min-width: 0;
  }
  .row input[type=number]:focus { border-color: #6366f1; }
  .row input[type=number]::-webkit-inner-spin-button { display: none; }
  select {
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.12);
    color: #fafafa;
    padding: 12px 14px;
    border-radius: 10px;
    font-size: 15px;
    font-family: inherit;
    font-weight: 600;
    outline: none;
    cursor: pointer;
    transition: border-color 0.2s;
    appearance: none;
    -webkit-appearance: none;
    min-width: 80px;
  }
  select:focus { border-color: #6366f1; }
  select option { background: #1a1a1a; }
  .swap-btn {
    background: rgba(99,102,241,0.12);
    border: 1px solid rgba(99,102,241,0.3);
    color: #6366f1;
    width: 42px; height: 42px;
    border-radius: 50%;
    font-size: 18px;
    cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: background 0.2s, transform 0.3s;
    flex-shrink: 0;
  }
  .swap-btn:hover { background: rgba(99,102,241,0.22); }
  .swap-btn:active { transform: rotate(180deg); }
  .result-box {
    background: rgba(99,102,241,0.08);
    border: 1px solid rgba(99,102,241,0.2);
    border-radius: 14px;
    padding: 24px;
    text-align: center;
    min-height: 90px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }
  .result-amount {
    font-size: 2.6rem;
    font-weight: 800;
    color: #6366f1;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }
  .result-label {
    font-size: 13px;
    color: rgba(250,250,250,0.35);
  }
  .rate-label {
    font-size: 12px;
    color: rgba(250,250,250,0.25);
    text-align: center;
  }
</style>
</head>
<body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>

<div class="card">
  <h2>Currency Converter</h2>
  <div class="row">
    <input type="number" id="amountInput" value="${amount}" min="0" step="any" />
    <select id="fromSelect"></select>
  </div>
  <div style="display:flex; align-items:center; justify-content:center;">
    <button class="swap-btn" id="swapBtn" title="Swap">\u21C5</button>
  </div>
  <div class="row" style="justify-content:flex-end;">
    <select id="toSelect"></select>
  </div>
  <div class="result-box" id="resultBox">
    <div class="result-amount">&mdash;</div>
  </div>
  <div class="rate-label" id="rateLabel"></div>
</div>

<script>
  // All rates relative to 1 USD
  const ratesToUSD = {
    USD: 1,
    EUR: 0.9214,
    GBP: 0.7893,
    JPY: 149.52,
    CAD: 1.3571,
    AUD: 1.5384,
    CHF: 0.8842,
    CNY: 7.2450,
    INR: 83.1200,
    MXN: 17.1500
  };

  const currencyNames = {
    USD: "US Dollar",
    EUR: "Euro",
    GBP: "British Pound",
    JPY: "Japanese Yen",
    CAD: "Canadian Dollar",
    AUD: "Australian Dollar",
    CHF: "Swiss Franc",
    CNY: "Chinese Yuan",
    INR: "Indian Rupee",
    MXN: "Mexican Peso"
  };

  const currencies = Object.keys(ratesToUSD);

  const fromSel = document.getElementById('fromSelect');
  const toSel = document.getElementById('toSelect');
  const amtInput = document.getElementById('amountInput');
  const resultBox = document.getElementById('resultBox');
  const rateLabel = document.getElementById('rateLabel');

  // Populate dropdowns
  currencies.forEach(function(c) {
    const o1 = document.createElement('option');
    o1.value = c; o1.textContent = c;
    fromSel.appendChild(o1);
    const o2 = document.createElement('option');
    o2.value = c; o2.textContent = c;
    toSel.appendChild(o2);
  });

  fromSel.value = currencies.includes("${from.toUpperCase()}") ? "${from.toUpperCase()}" : "USD";
  toSel.value = currencies.includes("${to.toUpperCase()}") ? "${to.toUpperCase()}" : "EUR";

  function getRate(fromC, toC) {
    // Convert via USD as base
    return ratesToUSD[toC] / ratesToUSD[fromC];
  }

  function convert() {
    var fromC = fromSel.value;
    var toC = toSel.value;
    var amount = parseFloat(amtInput.value);
    if (isNaN(amount)) {
      resultBox.innerHTML = '<div class="result-amount">&mdash;</div>';
      rateLabel.textContent = '';
      return;
    }
    var rate = getRate(fromC, toC);
    var result = amount * rate;
    var decimals = (toC === 'JPY') ? 0 : 2;
    var formatted = result.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    resultBox.innerHTML = '<div class="result-amount">' + formatted + '</div><div class="result-label">' + currencyNames[toC] + '</div>';
    rateLabel.textContent = '1 ' + fromC + ' = ' + rate.toFixed(4) + ' ' + toC;
  }

  document.getElementById('swapBtn').addEventListener('click', function() {
    var tmp = fromSel.value;
    fromSel.value = toSel.value;
    toSel.value = tmp;
    convert();
  });

  fromSel.addEventListener('change', convert);
  toSel.addEventListener('change', convert);
  amtInput.addEventListener('input', convert);

  convert();
</script>
</body>
</html>`;
}
