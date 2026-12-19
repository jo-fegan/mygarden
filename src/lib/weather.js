// Provider boundary for a future Open-Meteo integration. No requests are made yet.
export const weatherProvider = {
  name: "open-meteo",
  async getForecast() {
    throw new Error("Weather forecasts are not available yet.");
  },
};
