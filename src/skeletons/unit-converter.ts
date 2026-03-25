export function unitConverterSkeleton(params: Record<string, unknown>): string {
  const initCategory = (params.category as string) || 'length';
  const initFrom = (params.from as string) || '';
  const initTo = (params.to as string) || '';
  const initValue = (params.value as number | string) || '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Unit Converter</title>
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
      padding: 40px 16px 32px;
      gap: 24px;
    }
    #done-btn {
      position: fixed;
      top: 16px;
      right: 16px;
      background: transparent;
      border: 1px solid #333;
      color: #888;
      padding: 6px 14px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
      transition: all 0.2s;
      z-index: 9999;
    }
    #done-btn:hover { border-color: #6366f1; color: #6366f1; }
    h1 { font-size: 1.8rem; font-weight: 700; letter-spacing: -0.03em; }
    .main { width: 100%; max-width: 560px; display: flex; flex-direction: column; gap: 20px; }
    .category-tabs {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .cat-btn {
      background: #111;
      border: 1px solid #222;
      color: #888;
      padding: 8px 16px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
      font-family: inherit;
      transition: all 0.2s;
    }
    .cat-btn:hover { border-color: #6366f1; color: #6366f1; }
    .cat-btn.active { background: #6366f1; border-color: #6366f1; color: #fff; }
    .converter-card {
      background: #111;
      border: 1px solid #1e1e1e;
      border-radius: 16px;
      padding: 28px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .row {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    label { font-size: 12px; color: #555; text-transform: uppercase; letter-spacing: 0.08em; }
    input[type="number"] {
      background: #1a1a1a;
      border: 1px solid #2a2a2a;
      border-radius: 10px;
      color: #fafafa;
      font-size: 1.5rem;
      font-family: inherit;
      font-weight: 600;
      padding: 14px 16px;
      outline: none;
      width: 100%;
      transition: border-color 0.2s;
    }
    input[type="number"]:focus { border-color: #6366f1; }
    input[type="number"]::-webkit-outer-spin-button,
    input[type="number"]::-webkit-inner-spin-button { -webkit-appearance: none; }
    select {
      background: #1a1a1a;
      border: 1px solid #2a2a2a;
      color: #fafafa;
      padding: 10px 14px;
      border-radius: 10px;
      font-size: 14px;
      font-family: inherit;
      cursor: pointer;
      outline: none;
      width: 100%;
      transition: border-color 0.2s;
    }
    select:focus { border-color: #6366f1; }
    .pair-row {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      gap: 12px;
      align-items: end;
    }
    .swap-btn {
      background: #1a1a1a;
      border: 1px solid #333;
      color: #888;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      cursor: pointer;
      font-size: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s;
      margin-bottom: 0px;
    }
    .swap-btn:hover { border-color: #6366f1; color: #6366f1; transform: rotate(180deg); }
    .result-display {
      background: #0d0d1a;
      border: 1px solid #2d2b52;
      border-radius: 12px;
      padding: 20px;
      text-align: center;
    }
    .result-val {
      font-size: 2.2rem;
      font-weight: 700;
      color: #6366f1;
      letter-spacing: -0.03em;
      word-break: break-all;
    }
    .result-formula {
      font-size: 12px;
      color: #555;
      margin-top: 6px;
    }
  </style>
</head>
<body>
  <button id="done-btn" onclick="window.parent.postMessage('dissolve','*')">✕ Done</button>
  <h1>Unit Converter</h1>

  <div class="main">
    <div class="category-tabs" id="catTabs"></div>
    <div class="converter-card">
      <div class="row">
        <label>Value</label>
        <input type="number" id="valueInput" placeholder="0" />
      </div>
      <div class="pair-row">
        <div class="row">
          <label>From</label>
          <select id="fromUnit"></select>
        </div>
        <button class="swap-btn" id="swapBtn" title="Swap">⇄</button>
        <div class="row">
          <label>To</label>
          <select id="toUnit"></select>
        </div>
      </div>
      <div class="result-display">
        <div class="result-val" id="resultVal">—</div>
        <div class="result-formula" id="resultFormula"></div>
      </div>
    </div>
  </div>

  <script>
    const CATEGORIES = {
      length: {
        label: 'Length',
        units: {
          'm': 'Meter', 'km': 'Kilometer', 'cm': 'Centimeter', 'mm': 'Millimeter',
          'mi': 'Mile', 'yd': 'Yard', 'ft': 'Foot', 'in': 'Inch', 'nm': 'Nautical Mile'
        },
        toBase: {
          'm': v => v, 'km': v => v * 1000, 'cm': v => v / 100, 'mm': v => v / 1000,
          'mi': v => v * 1609.344, 'yd': v => v * 0.9144, 'ft': v => v * 0.3048,
          'in': v => v * 0.0254, 'nm': v => v * 1852
        },
        fromBase: {
          'm': v => v, 'km': v => v / 1000, 'cm': v => v * 100, 'mm': v => v * 1000,
          'mi': v => v / 1609.344, 'yd': v => v / 0.9144, 'ft': v => v / 0.3048,
          'in': v => v / 0.0254, 'nm': v => v / 1852
        }
      },
      weight: {
        label: 'Weight',
        units: {
          'kg': 'Kilogram', 'g': 'Gram', 'mg': 'Milligram', 'lb': 'Pound',
          'oz': 'Ounce', 't': 'Metric Ton', 'st': 'Stone'
        },
        toBase: {
          'kg': v => v, 'g': v => v / 1000, 'mg': v => v / 1e6, 'lb': v => v * 0.453592,
          'oz': v => v * 0.0283495, 't': v => v * 1000, 'st': v => v * 6.35029
        },
        fromBase: {
          'kg': v => v, 'g': v => v * 1000, 'mg': v => v * 1e6, 'lb': v => v / 0.453592,
          'oz': v => v / 0.0283495, 't': v => v / 1000, 'st': v => v / 6.35029
        }
      },
      temperature: {
        label: 'Temperature',
        units: { 'C': 'Celsius', 'F': 'Fahrenheit', 'K': 'Kelvin', 'R': 'Rankine' },
        toBase: {
          'C': v => v, 'F': v => (v - 32) * 5/9, 'K': v => v - 273.15, 'R': v => (v - 491.67) * 5/9
        },
        fromBase: {
          'C': v => v, 'F': v => v * 9/5 + 32, 'K': v => v + 273.15, 'R': v => (v + 273.15) * 9/5
        }
      },
      volume: {
        label: 'Volume',
        units: {
          'L': 'Liter', 'mL': 'Milliliter', 'm3': 'Cubic Meter',
          'gal': 'Gallon (US)', 'qt': 'Quart', 'pt': 'Pint',
          'cup': 'Cup', 'fl_oz': 'Fl. Ounce', 'tbsp': 'Tablespoon', 'tsp': 'Teaspoon'
        },
        toBase: {
          'L': v => v, 'mL': v => v / 1000, 'm3': v => v * 1000,
          'gal': v => v * 3.78541, 'qt': v => v * 0.946353, 'pt': v => v * 0.473176,
          'cup': v => v * 0.236588, 'fl_oz': v => v * 0.0295735,
          'tbsp': v => v * 0.0147868, 'tsp': v => v * 0.00492892
        },
        fromBase: {
          'L': v => v, 'mL': v => v * 1000, 'm3': v => v / 1000,
          'gal': v => v / 3.78541, 'qt': v => v / 0.946353, 'pt': v => v / 0.473176,
          'cup': v => v / 0.236588, 'fl_oz': v => v / 0.0295735,
          'tbsp': v => v / 0.0147868, 'tsp': v => v / 0.00492892
        }
      },
      speed: {
        label: 'Speed',
        units: {
          'm/s': 'Meters/sec', 'km/h': 'Km/hour', 'mph': 'Miles/hour',
          'knot': 'Knot', 'ft/s': 'Feet/sec', 'mach': 'Mach'
        },
        toBase: {
          'm/s': v => v, 'km/h': v => v / 3.6, 'mph': v => v * 0.44704,
          'knot': v => v * 0.514444, 'ft/s': v => v * 0.3048, 'mach': v => v * 343
        },
        fromBase: {
          'm/s': v => v, 'km/h': v => v * 3.6, 'mph': v => v / 0.44704,
          'knot': v => v / 0.514444, 'ft/s': v => v / 0.3048, 'mach': v => v / 343
        }
      }
    };

    let currentCat = '${initCategory}';
    if (!CATEGORIES[currentCat]) currentCat = 'length';

    const catTabs = document.getElementById('catTabs');
    const fromSelect = document.getElementById('fromUnit');
    const toSelect = document.getElementById('toUnit');
    const valueInput = document.getElementById('valueInput');
    const resultVal = document.getElementById('resultVal');
    const resultFormula = document.getElementById('resultFormula');

    Object.entries(CATEGORIES).forEach(([key, cat]) => {
      const btn = document.createElement('button');
      btn.className = 'cat-btn' + (key === currentCat ? ' active' : '');
      btn.textContent = cat.label;
      btn.addEventListener('click', () => switchCategory(key));
      catTabs.appendChild(btn);
    });

    function populateSelects(cat, fromVal, toVal) {
      const units = CATEGORIES[cat].units;
      const keys = Object.keys(units);
      fromSelect.innerHTML = '';
      toSelect.innerHTML = '';
      keys.forEach(k => {
        const o1 = new Option(units[k] + ' (' + k + ')', k);
        const o2 = new Option(units[k] + ' (' + k + ')', k);
        fromSelect.add(o1);
        toSelect.add(o2);
      });
      fromSelect.value = fromVal && units[fromVal] ? fromVal : keys[0];
      toSelect.value = toVal && units[toVal] ? toVal : (keys[1] || keys[0]);
    }

    function convert() {
      const val = parseFloat(valueInput.value);
      if (isNaN(val)) { resultVal.textContent = '—'; resultFormula.textContent = ''; return; }
      const cat = CATEGORIES[currentCat];
      const from = fromSelect.value;
      const to = toSelect.value;
      const base = cat.toBase[from](val);
      const result = cat.fromBase[to](base);
      const formatted = Math.abs(result) < 0.0001 || Math.abs(result) > 9999999
        ? result.toExponential(6)
        : parseFloat(result.toPrecision(10)).toString();
      resultVal.textContent = formatted + ' ' + to;
      resultFormula.textContent = val + ' ' + from + ' = ' + formatted + ' ' + to;
    }

    function switchCategory(cat) {
      currentCat = cat;
      document.querySelectorAll('.cat-btn').forEach((b, i) => {
        b.classList.toggle('active', Object.keys(CATEGORIES)[i] === cat);
      });
      populateSelects(cat, '', '');
      convert();
    }

    document.getElementById('swapBtn').addEventListener('click', () => {
      const tmp = fromSelect.value;
      fromSelect.value = toSelect.value;
      toSelect.value = tmp;
      convert();
    });

    valueInput.addEventListener('input', convert);
    fromSelect.addEventListener('change', convert);
    toSelect.addEventListener('change', convert);

    const initFrom = '${initFrom}';
    const initTo = '${initTo}';
    populateSelects(currentCat, initFrom, initTo);

    if ('${initValue}' !== '') {
      valueInput.value = '${initValue}';
    }
    convert();
  </script>
</body>
</html>`;
}
