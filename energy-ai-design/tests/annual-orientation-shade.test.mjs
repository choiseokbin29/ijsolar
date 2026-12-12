import test from 'node:test';
import assert from 'node:assert/strict';
import {simulateWeather} from '../web/solar-energy.mjs';

const start = Date.UTC(2025, 0, 1);
const rows = Array.from({length: 8760}, (_, index) => ({
  time: new Date(start + index * 3600000).toISOString(),
  dni: 650, dhi: 80, ghi: 500, temp: 20, wind: 2
}));
const weather = {rows, source: 'synthetic test fixture'};
const settings = {latitude: 37, longitude: 127, gamma: 0, systemLoss: 0, inverterEfficiency: 1};

function layout(azimuth, tilt) {
  const bearing = azimuth * Math.PI / 180;
  const slope = tilt * Math.PI / 180;
  const along = [Math.cos(bearing), -Math.sin(bearing), 0];
  const uphill = [-Math.sin(bearing) * Math.cos(slope), -Math.cos(bearing) * Math.cos(slope), Math.sin(slope)];
  return {
    kw: 1,
    parameters: {watts: 1000},
    structure: {cfg: {}, frame: {origin: [0, 0], ex: [1, 0], ey: [0, 1], u: [1, 0], v: [0, 1]}},
    panels: [{points3: [[0, 0, 0], along, along.map((x, index) => x + uphill[index]), uphill]}]
  };
}

test('yearly direction and tilt comparison uses identical synthetic weather', async () => {
  const south = await simulateWeather(layout(180, 20), weather, settings);
  const north = await simulateWeather(layout(0, 20), weather, settings);
  const flatSouth = await simulateWeather(layout(180, 0), weather, settings);
  const flatNorth = await simulateWeather(layout(0, 0), weather, settings);
  assert.ok(south.totals.shadedKwh > north.totals.shadedKwh);
  assert.ok(Math.abs(flatSouth.totals.shadedKwh - flatNorth.totals.shadedKwh) < 1e-8);
  assert.notEqual(south.totals.shadedKwh, flatSouth.totals.shadedKwh);
  assert.equal(south.coverage.annual, true);
});

test('annual shade correction preserves the reference and rejects incomplete annual coverage', async () => {
  const design = layout(180, 20);
  const obstacle = {id: 'synthetic-screen', east: -1, north: -3, base: 0, width: 2, depth: 1, height: 4};
  const clear = await simulateWeather(design, weather, settings);
  const shaded = await simulateWeather(design, weather, settings, [obstacle]);
  assert.equal(shaded.coverage.annual, true);
  assert.equal(shaded.totals.unshadedKwh, clear.totals.unshadedKwh);
  assert.ok(shaded.totals.lossKwh > 0);
  assert.ok(Math.abs(shaded.totals.unshadedKwh - shaded.totals.shadedKwh - shaded.totals.lossKwh) < 1e-8);
  const incomplete = await simulateWeather(design, {...weather, rows: rows.filter((_, i) => i !== 500)}, settings);
  assert.equal(incomplete.coverage.annual, false);
});
