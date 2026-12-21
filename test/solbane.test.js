'use strict';
/* Solbanen (v1.9): sommer- og vintersolverv i samme diagram, med kort for oppgang, nedgang, meridian og daglengde.
   Fasit for Baltimore: referansebildet fra Just In Weather (NOAA/pvlib), kontrollert mot en uavhengig NOAA-utregning.
   Tidene i bildet er rundet til nærmeste minutt, som i appen; klokkeslett sammenlignes med ±1 minutt. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./load');

const NOON = Date.UTC(2026, 9, 26, 12, 0, 0); // mandag 26. oktober 2026, 13:00 i Oslo
const BALTIMORE = { name: 'Baltimore', region: 'Maryland', lat: 39.2904, lon: -76.6122, tz: 'America/New_York' };
const SYDNEY = { name: 'Sydney', region: 'Australia', lat: -33.8688, lon: 151.2093, tz: 'Australia/Sydney' };
const TROMSO = { name: 'Tromsø', region: 'Troms', lat: 69.649, lon: 18.955, tz: 'Europe/Oslo' };
const LONGYEAR = { name: 'Longyearbyen', region: 'Svalbard', lat: 78.22, lon: 15.65, tz: 'Arctic/Longyearbyen' };
const QUITO = { name: 'Quito', region: 'Ecuador', lat: -0.18, lon: -78.47, tz: 'America/Guayaquil' };

const BAD = /NaN|undefined|Infinity|null/;
const mins = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const card = (env, which) => env.el('sbCards').innerHTML.split('<div class="sbcard">')[which + 1];
const field = (html, label) => new RegExp(label + '</dt><dd>([^<]+)').exec(html)?.[1];
// klokkeslett: appen oppgir nøyaktighet innenfor ett minutt, og NOAA-fasiten kan ligge på andre siden av en minuttgrense
const near = (actual, expected, what) => assert.ok(Math.abs(mins(actual) - mins(expected)) <= 1, `${what}: ${actual} mot ${expected}`);
const big = html => /<b class="num"[^>]*>([^<]+)<\/b>/.exec(html)?.[1];
const at = (ms, loc) => { const x = load({ now: ms }); x.api.setLoc(loc); return x; };

// ---------- Baltimore: tallene i referansebildet ----------
test('Baltimore: sommersolverv-kortet har samme tall som referansebildet', () => {
  const { env } = at(Date.UTC(2026, 11, 21, 17, 0, 0), BALTIMORE);
  const c = card(env, 0);
  assert.equal(big(c), '74,2°');
  near(field(c, 'Soloppgang'), '05:40', 'soloppgang');
  near(field(c, 'Solnedgang'), '20:36', 'solnedgang');
  near(field(c, 'Sol i meridian'), '13:08', 'meridian');
  assert.equal(field(c, 'Daglengde'), '14 t 56 min');
  assert.match(c, /søn\. 21\. juni/);
  near(/Solverv inntreffer kl\. (\d\d:\d\d)/.exec(c)[1], '04:24', 'solvervtidspunkt'); // 08:24:55 UTC
});

test('Baltimore: vintersolverv-kortet har samme tall som referansebildet', () => {
  const { env } = at(Date.UTC(2026, 11, 21, 17, 0, 0), BALTIMORE);
  const c = card(env, 1);
  assert.equal(big(c), '27,3°');
  near(field(c, 'Soloppgang'), '07:23', 'soloppgang');
  near(field(c, 'Solnedgang'), '16:47', 'solnedgang');
  near(field(c, 'Sol i meridian'), '12:05', 'meridian');
  assert.equal(field(c, 'Daglengde'), '9 t 24 min');
  assert.match(c, /man\. 21\. desember/);
  assert.match(c, /Solverv inntreffer kl\. 15:50/);
});

test('Baltimore: sommersola står like høyt som vintersolas middagshøyde kl. 08:16 og 18:01 (±1 min)', () => {
  const { env, api } = at(Date.UTC(2026, 11, 21, 17, 0, 0), BALTIMORE);
  const S = api.solsticeSet();
  assert.equal(S.cross.length, 2);
  const [a, b] = S.cross.map(t => mins(new Intl.DateTimeFormat('en-GB', { timeZone: BALTIMORE.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(t))));
  assert.ok(Math.abs(a - mins('08:16')) <= 1, 'formiddag ' + a);
  assert.ok(Math.abs(b - mins('18:01')) <= 1, 'ettermiddag ' + b);
  assert.match(env.el('sbCap').innerHTML, /like høyt som den gjør ved middag på vintersolverv \(27,3°\)/);
  // høyden ved de to tidspunktene skal være vintersolas middagshøyde
  for (const t of S.cross) assert.ok(Math.abs(api.refract(api.sunH(t, BALTIMORE.lat, BALTIMORE.lon).alt) - S.winter.noon) < 0.01);
});

test('Baltimore: forskjell i middagshøyde og daglengde står i teksten', () => {
  const { env } = at(Date.UTC(2026, 11, 21, 17, 0, 0), BALTIMORE);
  assert.match(env.el('sbCap').innerHTML, /<b>46,8°<\/b> i middagshøyde og <b>5 t 3[23] min<\/b> i daglengde/);
});

test('Solvervtidspunktene stemmer med publiserte tider for 2026 (Meeus kap. 27)', () => {
  const { api } = load({ now: NOON });
  const near = (ms, iso) => assert.ok(Math.abs(ms - Date.parse(iso)) < 90000, new Date(ms).toISOString());
  near(api.season(2026, 1), '2026-06-21T08:24:00Z');
  near(api.season(2026, 3), '2026-12-21T20:50:00Z');
});

// ---------- Uavhengig kontroll av middagshøyde og tider ----------
test('Middagshøyde ved solverv: 90° − |breddegrad − deklinasjon| (deklinasjon ±23,44°)', () => {
  for (const [loc, y] of [[BALTIMORE, 2026], [SYDNEY, 2026], [{ ...BALTIMORE, lat: 59.91, lon: 10.75, tz: 'Europe/Oslo' }, 2026]]) {
    const { api } = at(Date.UTC(y, 5, 21, 12, 0, 0), loc);
    const S = api.solsticeSet();
    const jun = S.north ? S.summer : S.winter, des = S.north ? S.winter : S.summer;
    const expJun = 90 - Math.abs(loc.lat - 23.44), expDes = 90 - Math.abs(loc.lat + 23.44);
    assert.ok(Math.abs(jun.noon - expJun) < 0.25, `${loc.name} juni ${jun.noon} mot ${expJun}`);
    assert.ok(Math.abs(des.noon - expDes) < 0.25, `${loc.name} des ${des.noon} mot ${expDes}`);
  }
});

// ---------- Sørlig halvkule ----------
test('Sørlig halvkule: sommer er desember, vinter er juni, og kortene står i riktig rekkefølge', () => {
  const { env, api } = at(NOON, SYDNEY);
  const S = api.solsticeSet();
  assert.equal(S.north, false);
  assert.equal(S.summer.m, 12);
  assert.equal(S.winter.m, 6);
  assert.match(card(env, 0), /Sommersolverv/);
  assert.match(card(env, 0), /21\. desember|22\. desember/);
  assert.ok(+big(card(env, 0)).replace(',', '.').replace('°', '') > 79 && +big(card(env, 0)).replace(',', '.').replace('°', '') < 80.2, big(card(env, 0)));
  assert.match(card(env, 1), /juni/);
});

test('Sørlig halvkule: diagrammet har nord i midten og sola går over nordhimmelen', () => {
  const { env } = at(NOON, SYDNEY);
  const svg = env.el('pathChart').innerHTML;
  assert.ok(!BAD.test(svg));
  const labels = [...svg.matchAll(/text-anchor="middle"[^>]*>([A-ZØ]{1,2})</g)].map(m => m[1]);
  assert.equal(labels[Math.floor(labels.length / 2)], 'N', labels.join(' '));
});

// ---------- Polare steder og ekvator ----------
test('Tromsø: midnattssol på sommersolverv og mørketid på vintersolverv, uten ugyldige tall', () => {
  const { env, api } = at(NOON, TROMSO);
  const s = card(env, 0), w = card(env, 1);
  assert.match(s, /midnattssol/);
  assert.equal(field(s, 'Daglengde'), '24 t 00 min');
  assert.match(w, /mørketid/);
  assert.match(w, /under horisonten/);
  assert.match(big(w), /^−\d/, 'solhøyden er negativ');
  assert.ok(!BAD.test(env.el('sbCards').innerHTML + env.el('sbCap').innerHTML + env.el('pathChart').innerHTML + env.el('sbLegend').innerHTML));
  assert.equal(api.solsticeSet().cross.length, 0, 'vintersola kommer aldri over horisonten');
  assert.ok(!/like høyt/.test(env.el('sbCap').innerHTML));
});

test('Longyearbyen og Quito: seksjonen tegnes uten feil', () => {
  for (const loc of [LONGYEAR, QUITO]) {
    const { env } = at(NOON, loc);
    const all = env.el('sbCards').innerHTML + env.el('sbCap').innerHTML + env.el('pathChart').innerHTML + env.el('sbLegend').innerHTML;
    assert.ok(!BAD.test(all), loc.name + ': ' + (BAD.exec(all) || [''])[0]);
    assert.ok(env.el('pathChart').innerHTML.length > 500, loc.name);
  }
});

test('Utvalg av steder og datoer gir aldri NaN eller tomme kort', () => {
  const places = [BALTIMORE, SYDNEY, TROMSO, LONGYEAR, QUITO, { name: 'Oslo', lat: 59.91, lon: 10.75, tz: 'Europe/Oslo' }];
  const dates = [[2026, 1, 1], [2026, 3, 20], [2026, 6, 21], [2026, 9, 23], [2026, 12, 21], [2027, 2, 28], [2028, 2, 29]];
  for (const p of places) {
    const { env, api } = at(NOON, p);
    for (const d of dates) {
      api.pickDate(...d);
      const all = env.el('sbCards').innerHTML + env.el('sbCap').innerHTML + env.el('pathChart').innerHTML + env.el('sbLegend').innerHTML + env.el('sbSub').textContent;
      assert.ok(!BAD.test(all), `${p.name} ${d.join('-')}: ${(BAD.exec(all) || [''])[0]}`);
      assert.equal((env.el('sbCards').innerHTML.match(/class="sbcard"/g) || []).length, 2, `${p.name} ${d.join('-')}`);
    }
  }
});

// ---------- Valgt dato og år ----------
test('Valgt dato vises som stiplet kurve og i tegnforklaringen, men ikke når datoen selv er et solverv', () => {
  const { env, api } = load({ now: NOON });
  assert.match(env.el('sbLegend').innerHTML, /I dag/, 'uten valgt dato heter den «I dag»');
  assert.match(env.el('pathChart').innerHTML, /data-kurve="valgt"/);
  api.pickDate(2026, 3, 20);
  assert.match(env.el('sbLegend').innerHTML, /Valgt 20\. mars/);
  assert.match(env.el('pathChart').innerHTML, /data-kurve="valgt"/);
  api.pickDate(2026, 12, 21);
  assert.ok(!/Valgt|I dag/.test(env.el('sbLegend').innerHTML), 'solvervdagen har sin egen kurve');
  assert.ok(!/data-kurve="valgt"/.test(env.el('pathChart').innerHTML));
  assert.match(env.el('sbLegend').innerHTML, /valgt dato/);
});

test('Byttet år gir nye solvervdatoer og ny overskrift', () => {
  const { env, api } = load({ now: NOON });
  assert.match(env.el('sbSub').textContent, /2026/);
  const a = card(env, 1);
  api.pickDate(2027, 5, 1);
  assert.match(env.el('sbSub').textContent, /2027/);
  assert.notEqual(card(env, 1), a, 'solvervtidspunktet endres fra år til år');
});

test('Bytte av sted regner solbanen på nytt', () => {
  const { env, api } = load({ now: NOON });
  const kr = big(card(env, 0));
  api.setLoc(SYDNEY);
  assert.notEqual(big(card(env, 0)), kr);
  assert.equal(api.solsticeSet().north, false);
});

// ---------- Diagrammet ----------
test('Solbane-diagrammet tilpasser seg bredden, og alt ligger innenfor', () => {
  const { env, api } = load({ now: NOON });
  const vb = () => /^0 0 (\d+) (\d+)$/.exec(env.el('pathChart').getAttribute('viewBox'));
  assert.equal(vb()[1], '720', 'uten målt bredde: full størrelse');
  env.el('pathChart').parentNode = { clientWidth: 320 };
  api.renderPathChart();
  assert.equal(vb()[1], '320');
  const xs = [...env.el('pathChart').innerHTML.matchAll(/ (?:x|x1|x2|cx)="(-?[\d.]+)"/g)].map(m => +m[1]);
  assert.ok(xs.length > 20 && xs.every(x => x >= 0 && x <= 320), 'x innenfor 0–320');
  const ys = [...env.el('pathChart').innerHTML.matchAll(/ (?:y|y1|y2|cy)="(-?[\d.]+)"/g)].map(m => +m[1]);
  assert.ok(ys.every(y => y >= 0 && y <= +vb()[2]), 'y innenfor høyden');
  env.el('pathChart').parentNode = { clientWidth: 1400 };
  api.renderPathChart();
  assert.equal(vb()[1], '720', 'aldri bredere enn 720');
  env.el('pathChart').parentNode = { clientWidth: 100 };
  api.renderPathChart();
  assert.equal(vb()[1], '240', 'aldri smalere enn 240');
  env.el('pathChart').parentNode = { clientWidth: 254 };  // 320 px bred telefon
  api.renderPathChart();
  assert.equal(vb()[1], '254', 'på smal telefon tegnes diagrammet i faktisk bredde, uten å klippes');
});

test('Solbane-diagrammet tegnes på nytt når vinduet endrer størrelse', () => {
  const { env } = load({ now: NOON });
  env.el('pathChart').parentNode = { clientWidth: 340 };
  env.winEvents.dispatch('resize');
  env.advance(500);
  assert.equal(env.el('pathChart').getAttribute('viewBox').split(' ')[2], '340');
});

test('Diagrammet har kompassretninger og gradskala, og beskrivelse for skjermlesere', () => {
  const { env } = at(Date.UTC(2026, 11, 21, 17, 0, 0), BALTIMORE);
  const svg = env.el('pathChart').innerHTML;
  for (const r of ['NØ', 'SØ', 'S', 'SV', 'NV']) assert.ok(svg.includes('>' + r + '<'), r);
  assert.match(svg, />0°</);
  assert.match(env.el('pathChart').getAttribute('aria-label'), /74,2 grader ved sommersolverv og 27,3 grader ved vintersolverv/);
});

test('Nå-markøren følger sola: synlig på dagtid, borte om natten', () => {
  const day = load({ now: NOON });
  day.api.pathNow(180, 20);
  assert.match(day.env.el('pathNow').innerHTML, /<circle/);
  day.api.pathNow(10, -15);
  assert.equal(day.env.el('pathNow').innerHTML, '');
});

test('Høydeskalaen går aldri over 90°, selv der sola står nesten i senit', () => {
  const { env } = at(NOON, SYDNEY);
  const svg = env.el('pathChart').innerHTML;
  const grader = [...svg.matchAll(/text-anchor="end"[^>]*>(\d+)°</g)].map(m => +m[1]);
  assert.ok(grader.length >= 4);
  assert.ok(Math.max(...grader) <= 90, grader.join(','));
  const { env: q } = at(NOON, { name: 'Tropene', lat: 23.4, lon: 10, tz: 'Africa/Algiers' });
  const g2 = [...q.el('pathChart').innerHTML.matchAll(/text-anchor="end"[^>]*>(\d+)°</g)].map(m => +m[1]);
  assert.ok(Math.max(...g2) <= 90, g2.join(','));
});

test('Tidsmerkene på sommerkurven tegnes etter kurvene, så de ikke skjules', () => {
  const { env } = at(Date.UTC(2026, 11, 21, 17, 0, 0), BALTIMORE);
  const svg = env.el('pathChart').innerHTML;
  const sisteKurve = svg.lastIndexOf('data-kurve');
  for (const m of svg.matchAll(/font-weight="600"[^>]*>(\d\d:\d\d)</g)) assert.ok(m.index > sisteKurve, m[1]);
  assert.equal([...svg.matchAll(/font-weight="600"[^>]*>(\d\d:\d\d)</g)].length, 2);
});

test('Polare forhold forklares i teksten: midnattssol og mørketid', () => {
  const { env } = at(NOON, TROMSO);
  const t = env.el('sbCap').innerHTML;
  assert.match(t, /Ved sommersolverv går ikke sola ned \(midnattssol\)\./);
  assert.match(t, /Ved vintersolverv er sola under horisonten hele døgnet \(mørketid\), og høyest −3,1°\./);
  const { env: e2 } = at(NOON, BALTIMORE);
  assert.ok(!/midnattssol|mørketid/.test(e2.el('sbCap').innerHTML), 'ingen polarmerknad på vanlige steder');
});

// ---------- Siden ----------
test('Solbanen er en egen seksjon med overskrift, og info-vinduet forklarer den', () => {
  const fs = require('node:fs');
  const { HTML } = require('./load');
  const src = fs.readFileSync(HTML, 'utf8');
  assert.match(src, /<section class="sbox" id="solbane" aria-labelledby="sbTitle">/);
  assert.match(src, /<b>Solbanen:<\/b>/);
  assert.match(src, /<b>v1\.9<\/b><span>Ny seksjon «Solbanen»/);
});
