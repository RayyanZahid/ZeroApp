export function calculatorSkeleton(params: { expression?: string }): string {
  const { expression = '' } = params;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Calculator</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #0a0a0a;
    color: #fafafa;
    font-family: system-ui, -apple-system, sans-serif;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .done-btn {
    position: fixed; top: 16px; right: 16px;
    background: rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.12);
    color: #fafafa; padding: 6px 14px; border-radius: 8px;
    cursor: pointer; font-size: 13px; font-family: inherit;
    transition: background 0.2s;
  }
  .done-btn:hover { background: rgba(255,255,255,0.14); }
  .calc {
    background: #111;
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 20px;
    padding: 24px;
    width: 340px;
    box-shadow: 0 24px 64px rgba(0,0,0,0.6);
  }
  .display {
    background: #0a0a0a;
    border-radius: 12px;
    padding: 16px 20px;
    margin-bottom: 20px;
    min-height: 90px;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    justify-content: flex-end;
    gap: 4px;
    overflow: hidden;
  }
  .display .expr {
    font-size: 13px;
    color: rgba(250,250,250,0.35);
    word-break: break-all;
    text-align: right;
    min-height: 18px;
    font-variant-numeric: tabular-nums;
  }
  .display .main {
    font-size: 2.4rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    word-break: break-all;
    text-align: right;
    line-height: 1.1;
  }
  .display .main.error { color: #ef4444; font-size: 1.4rem; }
  .grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }
  button.k {
    background: rgba(255,255,255,0.05);
    border: 1px solid rgba(255,255,255,0.07);
    color: #fafafa;
    border-radius: 10px;
    padding: 0;
    height: 60px;
    font-size: 16px;
    font-weight: 500;
    font-family: inherit;
    cursor: pointer;
    transition: background 0.15s, transform 0.08s;
    display: flex; align-items: center; justify-content: center;
  }
  button.k:hover { background: rgba(255,255,255,0.1); }
  button.k:active { transform: scale(0.94); background: rgba(255,255,255,0.14); }
  button.k.op { color: #6366f1; background: rgba(99,102,241,0.1); border-color: rgba(99,102,241,0.2); }
  button.k.op:hover { background: rgba(99,102,241,0.2); }
  button.k.eq { background: #6366f1; color: #fff; border-color: #6366f1; font-size: 20px; }
  button.k.eq:hover { background: #5254cc; }
  button.k.clear { color: #ef4444; background: rgba(239,68,68,0.1); border-color: rgba(239,68,68,0.2); }
  button.k.clear:hover { background: rgba(239,68,68,0.2); }
  button.k.sci { font-size: 12px; color: #a5b4fc; background: rgba(99,102,241,0.06); border-color: rgba(99,102,241,0.15); }
  button.k.sci:hover { background: rgba(99,102,241,0.14); }
  button.k.span2 { grid-column: span 2; }
</style>
</head>
<body>
<button class="done-btn" onclick="window.parent.postMessage('dissolve','*')">✕ Done</button>
<div class="calc">
  <div class="display">
    <div class="expr" id="exprDisplay"></div>
    <div class="main" id="mainDisplay">0</div>
  </div>
  <div class="grid">
    <!-- Scientific row -->
    <button class="k sci" onclick="appendSci('Math.sin(')">sin</button>
    <button class="k sci" onclick="appendSci('Math.cos(')">cos</button>
    <button class="k sci" onclick="appendSci('Math.tan(')">tan</button>
    <button class="k sci" onclick="appendSci('Math.sqrt(')">√</button>
    <button class="k sci" onclick="appendSci('Math.log(')">ln</button>
    <button class="k sci" onclick="appendSci('Math.PI')">π</button>
    <button class="k sci" onclick="appendSci('**')">xʸ</button>
    <button class="k sci" onclick="appendSci('Math.abs(')">|x|</button>
    <!-- Row 3 -->
    <button class="k clear" onclick="clearAll()">AC</button>
    <button class="k op" onclick="deleteLast()">⌫</button>
    <button class="k op" onclick="append('%')">%</button>
    <button class="k op" onclick="append('/')">÷</button>
    <!-- Row 4 -->
    <button class="k" onclick="append('7')">7</button>
    <button class="k" onclick="append('8')">8</button>
    <button class="k" onclick="append('9')">9</button>
    <button class="k op" onclick="append('*')">×</button>
    <!-- Row 5 -->
    <button class="k" onclick="append('4')">4</button>
    <button class="k" onclick="append('5')">5</button>
    <button class="k" onclick="append('6')">6</button>
    <button class="k op" onclick="append('-')">−</button>
    <!-- Row 6 -->
    <button class="k" onclick="append('1')">1</button>
    <button class="k" onclick="append('2')">2</button>
    <button class="k" onclick="append('3')">3</button>
    <button class="k op" onclick="append('+')">+</button>
    <!-- Row 7 -->
    <button class="k" onclick="append('(')"> ( </button>
    <button class="k" onclick="append('0')">0</button>
    <button class="k" onclick="append('.')">.</button>
    <button class="k eq" onclick="calculate()">=</button>
  </div>
</div>
<script>
  let expr = ${expression ? JSON.stringify(String(expression)) : "''"};
  let lastResult = null;
  let justCalculated = false;

  const mainDisp = document.getElementById('mainDisplay');
  const exprDisp = document.getElementById('exprDisplay');

  function updateDisplay(main, sub) {
    mainDisp.textContent = main || '0';
    mainDisp.className = 'main';
    exprDisp.textContent = sub || '';
  }

  function renderExpr() {
    let pretty = expr
      .replace(/Math\\.sin\\(/g,'sin(')
      .replace(/Math\\.cos\\(/g,'cos(')
      .replace(/Math\\.tan\\(/g,'tan(')
      .replace(/Math\\.sqrt\\(/g,'√(')
      .replace(/Math\\.log\\(/g,'ln(')
      .replace(/Math\\.abs\\(/g,'|')
      .replace(/Math\\.PI/g,'π')
      .replace(/\\*\\*/g,'↑')
      .replace(/\\*/g,'×')
      .replace(/\\//g,'÷');
    updateDisplay(pretty || '0', lastResult !== null ? '= ' + lastResult : '');
  }

  function append(ch) {
    if (justCalculated && /[0-9(]/.test(ch)) {
      expr = '';
    }
    justCalculated = false;
    // Auto-close parens hint
    if (ch === ')' && (expr.match(/\\(/g)||[]).length <= (expr.match(/\\)/g)||[]).length) return;
    expr += ch;
    renderExpr();
  }

  function appendSci(fn) {
    justCalculated = false;
    expr += fn;
    renderExpr();
  }

  function deleteLast() {
    justCalculated = false;
    // remove last function token or char
    const funcMatch = expr.match(/(Math\\.(sin|cos|tan|sqrt|log|abs|PI)\\(?)$/);
    if (funcMatch) { expr = expr.slice(0, expr.length - funcMatch[0].length); }
    else { expr = expr.slice(0, -1); }
    renderExpr();
  }

  function clearAll() {
    expr = '';
    lastResult = null;
    justCalculated = false;
    updateDisplay('0', '');
  }

  function calculate() {
    if (!expr.trim()) return;
    try {
      // Auto-close unclosed parens
      const open = (expr.match(/\\(/g)||[]).length;
      const close = (expr.match(/\\)/g)||[]).length;
      let evalExpr = expr + ')'.repeat(Math.max(0, open - close));
      // Handle % as /100
      evalExpr = evalExpr.replace(/(\\d+(?:\\.\\d+)?)%/g, '($1/100)');
      // eslint-disable-next-line no-new-func
      const result = Function('"use strict"; return (' + evalExpr + ')')();
      if (typeof result !== 'number' || !isFinite(result)) throw new Error('Invalid');
      const pretty = Number.isInteger(result) ? String(result) : parseFloat(result.toFixed(10)).toString();
      lastResult = pretty;
      exprDisp.textContent = expr.replace(/Math\\.sin\\(/g,'sin(').replace(/Math\\.cos\\(/g,'cos(').replace(/Math\\.tan\\(/g,'tan(').replace(/Math\\.sqrt\\(/g,'√(').replace(/Math\\.log\\(/g,'ln(').replace(/Math\\.abs\\(/g,'|').replace(/Math\\.PI/g,'π').replace(/\\*\\*/g,'↑').replace(/\\*/g,'×').replace(/\\//g,'÷') + ' =';
      mainDisp.textContent = pretty;
      mainDisp.className = 'main';
      expr = pretty;
      justCalculated = true;
    } catch(e) {
      mainDisp.textContent = 'Error';
      mainDisp.className = 'main error';
      lastResult = null;
    }
  }

  // Keyboard support
  document.addEventListener('keydown', e => {
    if (e.key >= '0' && e.key <= '9') append(e.key);
    else if (e.key === '+') append('+');
    else if (e.key === '-') append('-');
    else if (e.key === '*') append('*');
    else if (e.key === '/') { e.preventDefault(); append('/'); }
    else if (e.key === '.') append('.');
    else if (e.key === '(' ) append('(');
    else if (e.key === ')') append(')');
    else if (e.key === '%') append('%');
    else if (e.key === 'Enter' || e.key === '=') calculate();
    else if (e.key === 'Backspace') deleteLast();
    else if (e.key === 'Escape') clearAll();
  });

  // Init: if expression given, attempt to calculate
  if (expr) {
    renderExpr();
    calculate();
  }
</script>
</body>
</html>`;
}
