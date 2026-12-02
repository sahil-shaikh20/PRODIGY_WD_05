const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const geoBtn = document.getElementById("geoBtn");
const locationNameEl = document.getElementById("locationName");
const currentDateEl = document.getElementById("currentDate");
const tempValueEl = document.getElementById("tempValue");
const conditionTextEl = document.getElementById("conditionText");
const windValueEl = document.getElementById("windValue");
const humidityValueEl = document.getElementById("humidityValue");
const lightningBoltEl = document.getElementById("lightningBolt");
const forecastListEl = document.getElementById("forecastList");
const hourlyGridEl = document.getElementById("hourlyGrid");

const WMO_CODES = {
  0: ["Clear Sky", "☀"],
  1: ["Mainly Clear", "🌤"],
  2: ["Partly Cloudy", "⛅"],
  3: ["Overcast", "☁"],
  45: ["Foggy", "🌫"],
  48: ["Rime Fog", "🌫"],
  51: ["Light Drizzle", "🌦"],
  61: ["Light Rain", "🌧"],
  63: ["Moderate Rain", "🌧"],
  65: ["Heavy Rain", "🌧"],
  71: ["Light Snow", "❄"],
  80: ["Rain Showers", "🌦"],
  95: ["Storm with Rain", "⛈"],
  96: ["Thunderstorm", "⛈"],
};

function getWeatherInfo(code) {
  return WMO_CODES[code] || ["Cloudy", "☁"];
}

function formatDateHeader() {
  const now = new Date();
  return now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

async function fetchWeather(lat, lon, displayName) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m&daily=weather_code,temperature_2m_max&timezone=auto&forecast_days=6`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Weather fetch failed");
    const data = await res.json();

    locationNameEl.textContent = displayName;
    currentDateEl.textContent = `(${formatDateHeader()})`;

    const current = data.current;
    const [condText] = getWeatherInfo(current.weather_code);

    tempValueEl.textContent = Math.round(current.temperature_2m);
    conditionTextEl.textContent = condText;
    windValueEl.textContent = `${current.wind_speed_10m} km/h`;
    humidityValueEl.textContent = `${current.relative_humidity_2m}%`;
    lightningBoltEl.hidden = current.weather_code < 95;

    // 6-Day Forecast
    forecastListEl.innerHTML = data.daily.time
      .map((dateStr, idx) => {
        const dayName = new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
          weekday: "long",
        });
        const [desc, icon] = getWeatherInfo(data.daily.weather_code[idx]);
        const maxTemp = Math.round(data.daily.temperature_2m_max[idx]);
        return `
          <li class="forecast-item ${idx === 0 ? "today" : ""}">
            <span class="forecast-icon">${icon}</span>
            <div>
              <span class="forecast-day">${dayName}</span>
              <span class="forecast-cond">${desc}</span>
            </div>
            <span class="forecast-temp">${maxTemp}°</span>
          </li>`;
      })
      .join("");

    // 8-Hour Timeline
    const currentHour = new Date().getHours();
    const startIdx = Math.max(0, currentHour);
    const hours = data.hourly.time.slice(startIdx, startIdx + 8);
    const temps = data.hourly.temperature_2m.slice(startIdx, startIdx + 8);

    hourlyGridEl.innerHTML = hours
      .map((t, idx) => {
        const hh = t.slice(11, 16);
        const temp = Math.round(temps[idx]);
        const isActive = idx === 1;
        return `
          <div class="hour-item ${isActive ? "active" : ""}">
            <span class="hour-temp">${temp}°</span>
            ${isActive ? '<span class="hour-dot"></span>' : ""}
            <span class="hour-time">${hh}</span>
          </div>`;
      })
      .join("");
  } catch (err) {
    conditionTextEl.textContent = "Unable to load weather data.";
  }
}

async function searchCity(query) {
  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      query
    )}&count=1&language=en&format=json`;
    const res = await fetch(geoUrl);
    const data = await res.json();
    if (!data.results || data.results.length === 0) {
      conditionTextEl.textContent = `City "${query}" not found.`;
      return;
    }
    const place = data.results[0];
    const label = [place.name, place.country].filter(Boolean).join(", ");
    fetchWeather(place.latitude, place.longitude, label);
  } catch {
    conditionTextEl.textContent = "Search failed. Check your connection.";
  }
}

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = cityInput.value.trim();
  if (q) searchCity(q);
});

geoBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    conditionTextEl.textContent = "Geolocation not supported.";
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      fetchWeather(pos.coords.latitude, pos.coords.longitude, "Your Location");
    },
    () => {
      conditionTextEl.textContent = "Location permission denied.";
    }
  );
});

// Initial load: Mumbai
fetchWeather(19.076, 72.8777, "Mumbai, India");
