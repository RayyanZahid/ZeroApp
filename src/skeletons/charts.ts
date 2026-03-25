export function chartsSkeleton(params: Record<string, unknown>): string {
  const type = (params.type as string) || 'pie';
  const title = (params.title as string) || 'Chart';
  const labels = params.labels as string[] || ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon'];
  const data = params.data as number[] || [30, 25, 20, 15, 10];

  const labelsJson = JSON.stringify(labels);
  const dataJson = JSON.stringify(data);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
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
      padding: 32px 16px;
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
    .container {
      width: 100%;
      max-width: 700px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 24px;
    }
    h1 {
      font-size: 1.8rem;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: #fafafa;
    }
    .type-tabs {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: center;
    }
    .tab-btn {
      background: #111;
      border: 1px solid #222;
      color: #888;
      padding: 8px 18px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
      font-family: inherit;
      transition: all 0.2s;
    }
    .tab-btn:hover { border-color: #6366f1; color: #6366f1; }
    .tab-btn.active { background: #6366f1; border-color: #6366f1; color: #fff; }
    .chart-wrapper {
      background: #111;
      border: 1px solid #1e1e1e;
      border-radius: 16px;
      padding: 28px;
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    canvas { max-height: 420px; }
  </style>
</head>
<body>
  <button id="done-btn" onclick="window.parent.postMessage('dissolve','*')">✕ Done</button>
  <div class="container">
    <h1>${title}</h1>
    <div class="type-tabs">
      <button class="tab-btn" data-type="pie">Pie</button>
      <button class="tab-btn" data-type="bar">Bar</button>
      <button class="tab-btn" data-type="line">Line</button>
      <button class="tab-btn" data-type="doughnut">Doughnut</button>
    </div>
    <div class="chart-wrapper">
      <canvas id="myChart"></canvas>
    </div>
  </div>
  <script>
    const PALETTE = [
      '#6366f1','#8b5cf6','#ec4899','#f43f5e','#f97316',
      '#eab308','#22c55e','#14b8a6','#06b6d4','#3b82f6',
      '#a855f7','#e879f9'
    ];

    const labels = ${labelsJson};
    const data = ${dataJson};
    let currentType = '${type}';

    const ctx = document.getElementById('myChart').getContext('2d');
    let chart;

    function buildChart(type) {
      if (chart) chart.destroy();

      const isCartesian = type === 'bar' || type === 'line';
      const datasets = isCartesian
        ? [{
            label: '${title}',
            data,
            backgroundColor: type === 'line' ? 'rgba(99,102,241,0.15)' : PALETTE,
            borderColor: type === 'line' ? '#6366f1' : PALETTE,
            borderWidth: type === 'line' ? 2 : 1,
            fill: type === 'line',
            tension: 0.4,
            pointBackgroundColor: '#6366f1',
            pointRadius: type === 'line' ? 5 : 0,
          }]
        : [{
            data,
            backgroundColor: PALETTE,
            borderColor: '#0a0a0a',
            borderWidth: 2,
            hoverOffset: 8,
          }];

      chart = new Chart(ctx, {
        type,
        data: { labels, datasets },
        options: {
          responsive: true,
          plugins: {
            legend: {
              display: true,
              labels: { color: '#fafafa', font: { family: 'system-ui', size: 13 }, padding: 16 }
            },
            title: { display: false }
          },
          scales: isCartesian ? {
            x: { ticks: { color: '#888' }, grid: { color: '#1e1e1e' } },
            y: { ticks: { color: '#888' }, grid: { color: '#1e1e1e' } }
          } : {}
        }
      });
    }

    document.querySelectorAll('.tab-btn').forEach(btn => {
      if (btn.dataset.type === currentType) btn.classList.add('active');
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentType = btn.dataset.type;
        buildChart(currentType);
      });
    });

    buildChart(currentType);
  </script>
</body>
</html>`;
}
