export default function worldClock(): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;
  display:flex;flex-direction:column;align-items:center;padding:56px 20px 20px;height:100vh;overflow-y:auto}
.title{font-size:12px;color:rgba(255,255,255,.3);text-transform:uppercase;letter-spacing:3px;margin-bottom:24px}
.clocks{display:flex;flex-direction:column;gap:16px;width:100%;max-width:400px}
.clock{background:#18181b;border:1px solid rgba(255,255,255,.06);border-radius:16px;
  padding:20px 24px;display:flex;justify-content:space-between;align-items:center}
.city-name{font-size:16px;font-weight:600;color:rgba(255,255,255,.8)}
.city-date{font-size:12px;color:rgba(255,255,255,.3);margin-top:4px}
.city-time{font-size:32px;font-weight:200;font-variant-numeric:tabular-nums;
  font-family:'SF Mono',SFMono-Regular,Consolas,monospace}
.city-period{font-size:14px;color:#6366f1;margin-left:6px;font-weight:600}
.offset{font-size:11px;color:rgba(255,255,255,.25);margin-top:4px;text-align:right}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="title">World Clock</div>
<div class="clocks" id="clocks"></div>
<script>
const ctx = window.__ZERO_CONTEXT__ || {};
const DEFAULTS = [
  {name:'New York', tz:'America/New_York'},
  {name:'London', tz:'Europe/London'},
  {name:'Tokyo', tz:'Asia/Tokyo'},
  {name:'Sydney', tz:'Australia/Sydney'},
  {name:'Dubai', tz:'Asia/Dubai'}
];
const CITY_MAP = {
  'new york':'America/New_York','los angeles':'America/Los_Angeles','chicago':'America/Chicago',
  'london':'Europe/London','paris':'Europe/Paris','berlin':'Europe/Berlin','tokyo':'Asia/Tokyo',
  'sydney':'Australia/Sydney','dubai':'Asia/Dubai','mumbai':'Asia/Kolkata','shanghai':'Asia/Shanghai',
  'singapore':'Asia/Singapore','seoul':'Asia/Seoul','toronto':'America/Toronto',
  'sao paulo':'America/Sao_Paulo','moscow':'Europe/Moscow','cairo':'Africa/Cairo',
  'hong kong':'Asia/Hong_Kong','bangkok':'Asia/Bangkok','auckland':'Pacific/Auckland'
};
let cities = DEFAULTS;
if (ctx.data && ctx.data.cities && Array.isArray(ctx.data.cities)) {
  cities = ctx.data.cities.map(c => {
    const lower = c.toLowerCase();
    return {name: c, tz: CITY_MAP[lower] || lower};
  });
}

const container = document.getElementById('clocks');
cities.forEach((c, i) => {
  const div = document.createElement('div');
  div.className = 'clock';
  div.id = 'clock-' + i;
  div.innerHTML = '<div><div class="city-name">' + c.name + '</div><div class="city-date" id="date-'+i+'"></div></div>' +
    '<div style="text-align:right"><div><span class="city-time" id="time-'+i+'"></span><span class="city-period" id="period-'+i+'"></span></div>' +
    '<div class="offset" id="offset-'+i+'"></div></div>';
  container.appendChild(div);
});

function update() {
  const now = new Date();
  cities.forEach((c, i) => {
    try {
      const opts = {timeZone: c.tz, hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:true};
      const parts = new Intl.DateTimeFormat('en-US', opts).formatToParts(now);
      const h = parts.find(p=>p.type==='hour').value;
      const m = parts.find(p=>p.type==='minute').value;
      const s = parts.find(p=>p.type==='second').value;
      const dp = parts.find(p=>p.type==='dayPeriod').value;
      document.getElementById('time-'+i).textContent = h+':'+m+':'+s;
      document.getElementById('period-'+i).textContent = dp;
      const dateOpts = {timeZone: c.tz, weekday:'short', month:'short', day:'numeric'};
      document.getElementById('date-'+i).textContent = new Intl.DateTimeFormat('en-US', dateOpts).format(now);
      const local = now.getTimezoneOffset();
      const there = new Date(now.toLocaleString('en-US',{timeZone:c.tz}));
      const diff = Math.round((there - now - local*60000) / 3600000);
      const sign = diff >= 0 ? '+' : '';
      document.getElementById('offset-'+i).textContent = 'UTC' + sign + diff + 'h';
    } catch(e) {
      document.getElementById('time-'+i).textContent = '--:--';
    }
  });
}
update();
setInterval(update, 1000);
</script></body></html>`;
}
