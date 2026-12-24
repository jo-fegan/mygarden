import assert from "node:assert/strict";
import test from "node:test";
import { describeWeatherCode, weatherIcon } from "./weather.js";

test("weather forecast distinguishes drizzle and rain with icons", () => {
  assert.equal(describeWeatherCode(51), "Drizzle");
  assert.equal(weatherIcon(51), "🌦️");
  assert.equal(describeWeatherCode(63), "Rain");
  assert.equal(weatherIcon(63), "🌧️");
});
