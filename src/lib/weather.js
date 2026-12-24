const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

async function readJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Weather service request failed (${response.status}).`);
  return response.json();
}

export const weatherProvider = {
  name: "Open-Meteo",
  async getForecast(place) {
    const query = place.trim();
    if (!query) throw new Error("Enter a town or city to request its forecast.");
    const search = new URL(GEOCODING_URL);
    search.search = new URLSearchParams({ name: query, count: "1", language: "en", format: "json" });
    const locations = await readJson(search);
    const location = locations.results?.[0];
    if (!location) throw new Error(`No weather location found for “${query}”.`);

    const forecast = new URL(FORECAST_URL);
    forecast.search = new URLSearchParams({
      latitude: String(location.latitude),
      longitude: String(location.longitude),
      daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      forecast_days: "14",
      timezone: "auto",
    });
    const data = await readJson(forecast);
    return {
      place: [location.name, location.admin1, location.country].filter(Boolean).join(", "),
      dates: data.daily.time.map((date, index) => ({
        date,
        code: data.daily.weather_code[index],
        high: data.daily.temperature_2m_max[index],
        low: data.daily.temperature_2m_min[index],
        rainChance: data.daily.precipitation_probability_max[index],
      })),
    };
  },
};

export function describeWeatherCode(code) {
  if (code === 0) return "Clear";
  if ([1, 2].includes(code)) return "Partly cloudy";
  if (code === 3) return "Cloudy";
  if ([45, 48].includes(code)) return "Fog";
  if ([51, 53, 55, 56, 57].includes(code)) return "Drizzle";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Rain";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Snow";
  if ([95, 96, 99].includes(code)) return "Thunderstorm";
  return "Conditions unavailable";
}

export function weatherIcon(code) {
  if ([51, 53, 55, 56, 57].includes(code)) return "🌦️";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "🌧️";
  if ([95, 96, 99].includes(code)) return "⛈️";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "🌨️";
  if ([45, 48].includes(code)) return "🌫️";
  if ([1, 2, 3].includes(code)) return "☁️";
  if (code === 0) return "☀️";
  return "·";
}
