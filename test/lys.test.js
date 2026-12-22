'use strict';
/* Gyllen time og tussmørke (v1.11), og døgndiagrammets skala.
   Fasit: egen utregning med NOAA-formlene under, uavhengig av appens astronomi. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { load, HTML } = require('./load');

const L = (name, lat, lon, tz) => ({ name, region: '', lat, lon, tz });
const KRS = L('Kristiansand', 58.146, 7.996, 'Europe/Oslo');
const BALT = L('Baltimore', 39.2904, -76.6122, 'America/New_York');
const SYD = L('Sydney', -33.8688, 151.2093, 'Australia/Sydney');
const TROMSO = L('Tromsø', 69.649, 18.955, 'Europe/Oslo');
const LYB = L('Longyearbyen', 78.22, 15.65, 'Arctic/Longyearbyen');
const at = (loc, y, m, d) => { const x = load({ now: Date.UTC(2026, 9, 26, 12) }); x.api.setLoc(loc); x.api.pickDate(y, m, d); return x; };
const strip = h => h.replace(/<[^>]+>/g, '');
const rows = env => [...env.el('twRows').innerHTML.matchAll(/<tr><td>(.*?)<\/td>.*?<\/i>(.*?)<\/th><td>(.*?)<\/td>/g)].map(m => [strip(m[1]), strip(m[2]), strip(m[3])]);

// NOAA: tidspunkt (ms UTC) da solas sentrum passerer høyden alt; side −1 = morgen, +1 = kveld
function noaa(y, m, d, lat, lon, alt, side) {
  const R = Math.PI / 180, day0 = Date.UTC(y, m - 1, d);
  let t = day0 + 43200000 - lon * 240000;
  for (let i = 0; i < 8; i++) {
    const T = (t / 86400000 + 2440587.5 - 2451545) / 36525;
    const l0 = 280.46646 + T * (36000.76983 + T * 0.0003032), M = (357.52911 + T * 35999.05029) * R, e = 0.016708634 - T * 0.000042037;
    const C = Math.sin(M) * (1.914602 - T * 0.004817) + Math.sin(2 * M) * 0.019993 + Math.sin(3 * M) * 0.000289;
    const om = (125.04 - 1934.136 * T) * R, lam = (l0 + C - 0.00569 - 0.00478 * Math.sin(om)) * R;
    const ep = (23.439291 - T * 0.0130042 + 0.00256 * Math.cos(om)) * R, dec = Math.asin(Math.sin(ep) * Math.sin(lam));
    const y2 = Math.tan(ep / 2) ** 2, L0 = l0 * R;
    const eot = 4 / R * (y2 * Math.sin(2 * L0) - 2 * e * Math.sin(M) + 4 * e * y2 * Math.sin(M) * Math.cos(2 * L0) - y2 * y2 / 2 * Math.sin(4 * L0) - 1.25 * e * e * Math.sin(2 * M));
    const ha = Math.acos((Math.sin(alt * R) - Math.sin(lat * R) * Math.sin(dec)) / (Math.cos(lat * R) * Math.cos(dec))) / R;
    t = day0 + (720 - 4 * lon - eot + side * 4 * ha) * 60000;
  }
  return t;
}

test('Alle grensene stemmer med NOAA-formlene innen 30 sekunder', () => {
  let n = 0;
  for (const [loc, y, m, d] of [[KRS, 2026, 12, 22], [KRS, 2026, 3, 20], [BALT, 2026, 6, 21], [BALT, 2026, 12, 21], [SYD, 2026, 9, 1]]) {
    const T = at(loc, y, m, d).api.twilight();
    for (const [half, side] of [[T.am, -1], [T.pm, 1]]) for (const [p, k, alt] of [['gull', 'dark', -4], ['gull', 'light', 6], ['borg', 'dark', -6], ['naut', 'dark', -12], ['astro', 'dark', -18], ['borg', 'light', -0.8333]]) {
      const diff = Math.abs(half.phases[p][k] - noaa(y, m, d, loc.lat, loc.lon, alt, side)) / 1000;
      assert.ok(diff < 30, `${loc.name} ${m}/${d} ${p} ${k}: ${diff.toFixed(0)} s`); n++;
    }
  }
  assert.equal(n, 60);
});

test('Fasene henger sammen: hver fase slutter der den neste begynner, og nedgang er lik solpanelet', () => {
  const { api } = at(KRS, 2026, 12, 22), T = api.twilight();
  for (const h of [T.am, T.pm]) {
    assert.equal(h.phases.borg.dark, h.phases.naut.light);
    assert.equal(h.phases.naut.dark, h.phases.astro.light);
    assert.equal(h.phases.astro.dark, h.phases.natt.light);
  }
  assert.ok(Math.abs(T.pm.edge - api.day.sun.sets[0]) < 1000 && Math.abs(T.am.edge - api.day.sun.rises[0]) < 1000);
});

test('Vinter i Kristiansand: tabell i symmetrisk rekkefølge og tekst med tid etter solnedgang', () => {
  const { env } = at(KRS, 2026, 12, 22), r = rows(env);
  assert.deepEqual(r.map(x => x[1]), ['Gyllen time', 'Borgerlig tussmørke', 'Nautisk tussmørke', 'Astronomisk tussmørke', 'Helt mørkt']);
  assert.match(r[1][0], /^\d\d:\d\d–\d\d:\d\d$/); assert.match(r[1][2], /^\d\d:\d\d–\d\d:\d\d$/);
  assert.match(r[4][0], /^til \d\d:\d\d$/); assert.match(r[4][2], /^fra \d\d:\d\d$/);
  assert.match(strip(env.el('twText').innerHTML), /^Sola går ned kl\. 15:\d\d, men i klarvær er det lyst nok ute til kl\. 16:\d\d \(\d\d min senere\)\. Helt mørkt blir det kl\. \d\d:\d\d\.$/);
  assert.equal(env.el('twNote').hidden, true);
});

test('Sommer i Kristiansand: aldri helt mørkt, og tider etter midnatt merkes med neste dag', () => {
  const { env, api } = at(KRS, 2026, 6, 21), r = rows(env), T = api.twilight();
  assert.deepEqual([r[3][0], r[3][2], r[4][0], r[4][2]], ['–', '–', '–', '–']);
  assert.match(r[2][0], /^til /); assert.match(r[2][2], /^fra /);
  assert.match(strip(env.el('twText').innerHTML), /Helt mørkt blir det ikke denne natten\.$/);
  assert.ok(T.pm.civil > T.pm.edge && T.am.civil < T.am.edge);
  if (T.pm.civil >= api.day.t1) assert.match(env.el('twNote').textContent, /\+1 = neste dag/);
});

test('Tidspunkt etter midnatt får +1 og forklaring', () => {
  const { env, api } = at(L('Stavanger', 58.97, 5.73, 'Europe/Oslo'), 2026, 6, 21);
  assert.ok(api.twilight().pm.civil > api.day.t1, 'forutsetning: slutter etter midnatt');
  assert.match(rows(env)[1][2], /\+1$/);
  assert.equal(env.el('twNote').hidden, false);
  assert.match(strip(env.el('twText').innerHTML), /neste dag/);
});

test('Polare forhold: midnattssol, mørketid med tussmørke, og mørkt midt på dagen', () => {
  assert.match(at(TROMSO, 2026, 6, 21).env.el('twText').innerHTML, /^Sola går ikke ned, så det blir ikke mørkt\.$/);
  assert.match(strip(at(TROMSO, 2026, 12, 21).env.el('twText').innerHTML), /^Sola står ikke opp, men det er tussmørke med brukbart lys fra kl\. \d\d:\d\d til kl\. \d\d:\d\d\. Helt mørkt blir det kl\./);
  assert.match(at(LYB, 2026, 12, 21).env.el('twText').innerHTML, /mørkt ute også midt på dagen/);
  assert.match(strip(at(L('Trondheim', 63.43, 10.39, 'Europe/Oslo'), 2026, 6, 21).env.el('twText').innerHTML), /lyst nok ute hele natten\.$/);
});

test('Hele året på sju steder: ingen ugyldige verdier, og båndet dekker nøyaktig ett døgn', () => {
  for (const loc of [KRS, BALT, SYD, TROMSO, LYB, L('Quito', -0.18, -78.47, 'America/Guayaquil'), L('Pol', 89.9, 0, 'UTC')]) {
    const x = at(loc, 2026, 1, 1);
    for (let i = 0; i < 365; i += 9) {
      const dt = new Date(Date.UTC(2026, 0, 1 + i)); x.api.pickDate(2026, dt.getUTCMonth() + 1, dt.getUTCDate());
      const bar = x.env.el('twBar').innerHTML, all = x.env.el('twRows').innerHTML + x.env.el('twText').innerHTML + bar;
      assert.ok(!/NaN|undefined|null|Infinity/.test(all), loc.name + ' ' + dt.toISOString());
      const sum = [...bar.matchAll(/data-fase="(?!gull)\w+" x="[\d.]+" y="4" width="([\d.]+)"/g)].reduce((a, m) => a + +m[1], 0);
      assert.ok(Math.abs(sum - 718) < 1, `${loc.name} ${dt.toISOString()}: ${sum}`);
    }
  }
});

test('Døgndiagrammet: sol- og månekurven flater aldri ut i bunnen', () => {
  for (const [loc, m, d] of [[KRS, 12, 21], [KRS, 6, 21], [L('Quito', -0.18, -78.47, 'America/Guayaquil'), 3, 20], [SYD, 6, 21]]) {
    const { env } = at(loc, 2026, m, d), svg = env.el('chart').innerHTML;
    for (const col of ['sun', 'moon']) {
      const path = new RegExp(`<path d="([^"]+)" fill="none" stroke="var\\(--${col}\\)" stroke-width="2\\.[26]"`).exec(svg)[1];
      const ys = path.slice(1).split('L').map(p => +p.split(',')[1]), low = Math.max(...ys);
      assert.ok(ys.filter(y => y === low).length <= 8, `${loc.name} ${m}/${d} ${col}: flat i ${ys.filter(y => y === low).length} punkter`);
      assert.ok(low <= 204);
    }
  }
});

test('Rainbow: ingen emoji ligger oppå diagrammene', () => {
  assert.ok(!/\.svgwrap::(after|before)/.test(fs.readFileSync(HTML, 'utf8')));
});
