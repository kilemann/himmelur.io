'use strict';
/* Kart (v1.16): lyset over Europa. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./load');
const now = Date.UTC(2026, 9, 26, 12), R = Math.PI / 180;
const open = (loc, d) => { const x = load({ now }); if (loc) x.api.setLoc(loc); x.env.el('tab-kart').click(); if (d) x.api.pickDate(...d); return x; };
const slide = (env, v) => { env.el('mslider').value = String(v); env.el('mslider').dispatch('input', { target: env.el('mslider') }); };
const time = env => env.el('maptime').textContent;

test('Projeksjonen er den samme som kartdataene er laget med (fasit fra d3-geo)', () => {
  const { api } = load({ now });
  for (const [lat, lon, x, y] of [[58.146, 7.996, 437.77, 321.58], [71.17, 25.78, 597.73, 9.40], [64.15, -21.9, 157.52, 93.54], [38.72, -9.14, 96.38, 720.52], [55.75, 37.6, 818.84, 324.19]]) {
    const p = api.mapXY(lat, lon); assert.ok(Math.hypot(p[0] - x, p[1] - y) < 0.02, `${lat},${lon}: ${p}`);
  }
});

test('Pikselvektorene er riktig plassert, og solhøyden er lik appens egen utregning', () => {
  const { api } = load({ now }), v = api.mapVecs();
  for (const t of [now, Date.UTC(2026, 5, 21, 1), Date.UTC(2026, 11, 21, 15, 30)]) {
    const s = api.sunVec(t);
    for (let i = 777; i < v.length / 3; i += 9973) {
      const [a, b, c] = [v[3 * i], v[3 * i + 1], v[3 * i + 2]], lat = Math.asin(c) / R, lon = Math.atan2(b, a) / R;
      assert.ok(Math.abs(Math.hypot(a, b, c) - 1) < 1e-6);
      const p = api.mapXY(lat, lon), k = i % api.MAP.cw, j = Math.floor(i / api.MAP.cw);
      assert.ok(Math.hypot(p[0] - (2 * k + 1), p[1] - (2 * j + 1)) < 0.01);
      assert.ok(Math.abs(Math.asin(a * s[0] + b * s[1] + c * s[2]) / R - api.sunH(t, lat, lon).alt) < 0.02);
    }
  }
});

test('Lysfasen på kartet stemmer med oppgang og nedgang i panelet', () => {
  const { api } = open(), at = (t, lat, lon) => { const [x, y] = api.mapXY(lat, lon); return Math.round(api.mapBands(t)[Math.floor(y / 2) * api.MAP.cw + Math.floor(x / 2)] / 16); };
  const { lat, lon } = { lat: 58.146, lon: 7.996 }, up = api.day.sun.rises[0], dn = api.day.sun.sets[0];
  assert.deepEqual([at(up - 180000, lat, lon), at(up + 180000, lat, lon), at(dn - 180000, lat, lon), at(dn + 180000, lat, lon)], [1, 0, 0, 1]);
  const mid = api.mapBands(Date.UTC(2026, 11, 21, 23, 30)); assert.ok(mid.every(b => b === 64), 'midtvinters midnatt: natt overalt');
  const jun = api.mapBands(Date.UTC(2026, 5, 21, 23, 0)); assert.equal(new Set([...jun].map(b => Math.round(b / 16))).size, 5, 'sommernatt: alle fem fasene samtidig');
});

test('Slideren går fra midnatt til midnatt i stedets tid, og «Følg klokka» går tilbake til nå', () => {
  const { env } = open();
  assert.equal(time(env), '13:00'); assert.equal(env.el('maplive').hidden, true);
  for (const [v, s] of [[0, '00:00'], [485, '08:05'], [1435, '23:55'], [1440, '24:00']]) { slide(env, v); assert.equal(time(env), s); }
  assert.equal(env.el('maplive').hidden, false);
  env.el('maplive').click(); assert.equal(time(env), '13:00'); assert.equal(env.el('maplive').hidden, true);
});

test('Valgt klokkeslett beholdes når årsslideren flyttes', () => {
  const { env, api } = open(); slide(env, 1320); const a = env.el('mapinfo').textContent;
  assert.match(a, /helt mørkt/);
  api.pickDate(2026, 6, 21); assert.equal(time(env), '22:00'); assert.match(env.el('mapinfo').textContent, /^Sol \d.*dagslys$/);
});

test('Sommertid: slideren dekker 23 og 25 timer', () => {
  for (const [d, n] of [[[2026, 3, 29], 1380], [[2026, 10, 25], 1500], [[2026, 6, 1], 1440]]) {
    const { env } = open(null, d); assert.equal(+env.el('mslider').max, n); slide(env, n); assert.equal(time(env), '24:00');
  }
});

test('Steder utenfor kartet får beskjed i stedet for markør, uten ugyldige tall', () => {
  for (const [name, lat, lon, tz, out] of [['Sydney', -33.87, 151.2, 'Australia/Sydney', true], ['Longyearbyen', 78.22, 15.65, 'Arctic/Longyearbyen', true], ['Antipode', -53, -167, 'UTC', true], ['Oslo', 59.91, 10.75, 'Europe/Oslo', false]]) {
    const h = open({ name, region: '', lat, lon, tz }).env.el('mapmark').innerHTML;
    assert.equal(/utenfor kartet/.test(h), out, name); assert.equal(/<circle/.test(h), !out); assert.ok(!/NaN/.test(h));
  }
});
