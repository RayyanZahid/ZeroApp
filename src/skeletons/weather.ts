export function weatherSkeleton(params: { city?: string }): string {
  const { city = '' } = params;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Weather</title>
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
  .card {
    background: #111;
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 20px;
    padding: 36px 44px;
    width: 360px;
    box-shadow: 0 24px 64px rgba(0,0,0,0.5);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    animation: fadeIn 0.4s ease;
  }
  @keyframes fadeIn { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:none; } }
  .city-name { font-size: 1.5rem; font-weight: 700; margin-bottom: 2px; }
  .local-time { font-size: 0.85rem; color: rgba(250,250,250,0.4); margin-bottom: 8px; }
  .weather-icon { font-size: 4.5rem; line-height: 1; margin: 4px 0; }
  .temp { font-size: 3.2rem; font-weight: 800; letter-spacing: -0.03em; color: #6366f1; }
  .temp-secondary { font-size: 1rem; color: rgba(250,250,250,0.4); margin-top: -4px; }
  .condition { font-size: 1.05rem; color: rgba(250,250,250,0.55); text-transform: capitalize; margin-bottom: 8px; }
  .details {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    width: 100%;
    margin-top: 6px;
  }
  .detail-item {
    background: rgba(255,255,255,0.04);
    border-radius: 10px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .detail-label { font-size: 11px; color: rgba(250,250,250,0.35); text-transform: uppercase; letter-spacing: 0.08em; }
  .detail-value { font-size: 1rem; font-weight: 600; }
  .search-row {
    display: flex; gap: 8px; margin-top: 8px;
  }
  .search-row select {
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.12);
    color: #fafafa;
    padding: 10px 14px;
    border-radius: 10px;
    font-size: 14px;
    font-family: inherit;
    outline: none;
    cursor: pointer;
    appearance: none;
    -webkit-appearance: none;
    min-width: 200px;
    transition: border-color 0.2s;
  }
  .search-row select:focus { border-color: #6366f1; }
  .search-row select option { background: #1a1a1a; }
</style>
</head>
<body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>

<div class="card" id="card"></div>
<div class="search-row">
  <select id="citySelect">
    <option value="Tokyo">Tokyo</option>
    <option value="New York">New York</option>
    <option value="London">London</option>
    <option value="Paris">Paris</option>
    <option value="Sydney">Sydney</option>
    <option value="Dubai">Dubai</option>
    <option value="San Francisco">San Francisco</option>
    <option value="Berlin">Berlin</option>
  </select>
</div>

<script>
  const weatherData = {
    "Tokyo": { tempC: 22, condition: "Partly Cloudy", icon: "\u26C5", humidity: 65, windMph: 8, tz: "Asia/Tokyo" },
    "New York": { tempC: 18, condition: "Sunny", icon: "\u2600\uFE0F", humidity: 52, windMph: 12, tz: "America/New_York" },
    "London": { tempC: 14, condition: "Rainy", icon: "\uD83C\uDF27\uFE0F", humidity: 80, windMph: 15, tz: "Europe/London" },
    "Paris": { tempC: 16, condition: "Cloudy", icon: "\u2601\uFE0F", humidity: 72, windMph: 10, tz: "Europe/Paris" },
    "Sydney": { tempC: 26, condition: "Sunny", icon: "\u2600\uFE0F", humidity: 45, windMph: 14, tz: "Australia/Sydney" },
    "Dubai": { tempC: 38, condition: "Clear & Hot", icon: "\uD83D\uDD25", humidity: 25, windMph: 6, tz: "Asia/Dubai" },
    "San Francisco": { tempC: 17, condition: "Foggy", icon: "\uD83C\uDF2B\uFE0F", humidity: 78, windMph: 18, tz: "America/Los_Angeles" },
    "Berlin": { tempC: 12, condition: "Overcast", icon: "\u2601\uFE0F", humidity: 68, windMph: 11, tz: "Europe/Berlin" }
  };

  const cities = Object.keys(weatherData);
  const requestedCity = "${city.replace(/"/g, '\\"')}";

  function getCity(name) {
    if (name && weatherData[name]) return name;
    // Try case-insensitive match
    const lower = (name || '').toLowerCase();
    const match = cities.find(c => c.toLowerCase() === lower);
    if (match) return match;
    // Random city
    return cities[Math.floor(Math.random() * cities.length)];
  }

  function cToF(c) { return Math.round(c * 9 / 5 + 32); }

  function renderWeather(cityName) {
    const data = weatherData[cityName];
    const tempF = cToF(data.tempC);
    let localTime = '';
    try {
      localTime = new Date().toLocaleTimeString('en-US', { timeZone: data.tz, hour: '2-digit', minute: '2-digit', hour12: true });
    } catch(e) {
      localTime = '--:--';
    }
    let localDate = '';
    try {
      localDate = new Date().toLocaleDateString('en-US', { timeZone: data.tz, weekday: 'short', month: 'short', day: 'numeric' });
    } catch(e) {
      localDate = '';
    }

    document.getElementById('card').innerHTML =
      '<div class="city-name">' + cityName + '</div>' +
      '<div class="local-time">' + localDate + ' &middot; ' + localTime + '</div>' +
      '<div class="weather-icon">' + data.icon + '</div>' +
      '<div class="temp">' + tempF + '&deg;F</div>' +
      '<div class="temp-secondary">' + data.tempC + '&deg;C</div>' +
      '<div class="condition">' + data.condition + '</div>' +
      '<div class="details">' +
        '<div class="detail-item"><span class="detail-label">Humidity</span><span class="detail-value">' + data.humidity + '%</span></div>' +
        '<div class="detail-item"><span class="detail-label">Wind</span><span class="detail-value">' + data.windMph + ' mph</span></div>' +
      '</div>';

    document.getElementById('citySelect').value = cityName;
  }

  document.getElementById('citySelect').addEventListener('change', function() {
    renderWeather(this.value);
  });

  renderWeather(getCity(requestedCity));
</script>
</body>
</html>`;
}
