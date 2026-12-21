'use strict';
/* Skins (v1.10): Mørk, Himmel, Lys, Solnedgang og Rainbow. Valg, lagring, systemets modus, meny og tastatur,
   og fargene i selve CSS-en: alle tokens finnes, Mørk er uendret, og kontrasten (WCAG 2.x) holder for hvert skin. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { load, HTML } = require('./load');

const NOON = Date.UTC(2026, 9, 26, 12, 0, 0);
const KEY = 'himmelur.skin';
const src = fs.readFileSync(HTML, 'utf8');
const dark = { matchMedia: () => ({ matches: true, addEventListener() {} }) };
const light = { matchMedia: () => ({ matches: false, addEventListener() {} }) };
const skinOf = env => env.document.documentElement.getAttribute('data-skin');
const key = (env, k) => env.document.dispatch('keydown', { key: k });

// ---------- Valg og lagring ----------
test('Fem skins i riktig rekkefølge: Mørk, Himmel, Lys, Solnedgang, Rainbow', () => {
  const { api } = load({ now: NOON });
  assert.deepEqual([...api.SKINS].map(k => k.id), ['dark', 'himmel', 'light', 'solnedgang', 'rainbow']);
  assert.deepEqual([...api.SKINS].map(k => k.name), ['Mørk', 'Himmel', 'Lys', 'Solnedgang', 'Rainbow']);
});

test('Uten eget valg følger siden systemet: mørkt gir Mørk, lyst gir Lys', () => {
  assert.equal(skinOf(load({ now: NOON, ...dark }).env), 'dark');
  assert.equal(skinOf(load({ now: NOON, ...light }).env), 'light');
});

test('Lagret skin brukes, også når systemet er mørkt', () => {
  for (const id of ['himmel', 'solnedgang', 'rainbow', 'light']) {
    const { env } = load({ now: NOON, ...dark, storage: { [KEY]: id } });
    assert.equal(skinOf(env), id);
  }
});

test('Ugyldig lagret skin ignoreres, og siden følger systemet', () => {
  for (const bad of ['', 'neon', '<b>x</b>', 'Rainbow', '__proto__', 'null']) {
    const { env } = load({ now: NOON, ...dark, storage: { [KEY]: bad } });
    assert.equal(skinOf(env), 'dark', JSON.stringify(bad));
  }
});

test('setSkin bytter skin, lagrer valget og oppdaterer theme-color', () => {
  const { env, api } = load({ now: NOON, ...light });
  assert.equal(api.setSkin('rainbow'), true);
  assert.equal(skinOf(env), 'rainbow');
  assert.equal(env.storage.get(KEY), 'rainbow');
  assert.equal(env.el('themecolor').getAttribute('content'), '#FFC2E2');
  api.setSkin('solnedgang');
  assert.equal(env.el('themecolor').getAttribute('content'), '#140D2B');
});

test('Ukjent skin gjør ingenting', () => {
  const { env, api } = load({ now: NOON, ...light });
  assert.equal(api.setSkin('neon'), false);
  assert.equal(skinOf(env), 'light');
  assert.equal(env.storage.has(KEY), false);
});

test('Lagring som feiler (privat modus) stopper ikke skiftet', () => {
  const { env, api } = load({ now: NOON, ...light, storageFails: true });
  assert.doesNotThrow(() => api.setSkin('himmel'));
  assert.equal(skinOf(env), 'himmel');
});

test('Valget er uavhengig av sted og dato: byttet sted beholder skin', () => {
  const { env, api } = load({ now: NOON, ...light });
  api.setSkin('rainbow');
  api.setLoc({ name: 'Tromsø', region: 'Troms', lat: 69.649, lon: 18.955, tz: 'Europe/Oslo' });
  api.pickDate(2026, 6, 21);
  assert.equal(skinOf(env), 'rainbow');
});

// ---------- Meny ----------
test('Menyen har fem valg, og bare det aktive er avmerket', () => {
  const { env, api } = load({ now: NOON, ...light, storage: { [KEY]: 'himmel' } });
  const h = env.el('skinmenu').innerHTML;
  assert.equal((h.match(/role="menuitemradio"/g) || []).length, 5);
  assert.equal((h.match(/aria-checked="true"/g) || []).length, 1);
  assert.match(h, /aria-checked="true" data-skin="himmel"/);
  api.setSkin('solnedgang');
  assert.match(env.el('skinmenu').innerHTML, /aria-checked="true" data-skin="solnedgang"/);
  assert.equal((env.el('skinmenu').innerHTML.match(/aria-checked="true"/g) || []).length, 1);
});

test('Menyen åpnes og lukkes med knappen, og aria-expanded følger med', () => {
  const { env } = load({ now: NOON, ...light });
  assert.equal(env.el('skinmenu').hidden, true);
  env.el('skinbtn').click();
  assert.equal(env.el('skinmenu').hidden, false);
  assert.equal(env.el('skinbtn').getAttribute('aria-expanded'), 'true');
  env.el('skinbtn').click();
  assert.equal(env.el('skinmenu').hidden, true);
  assert.equal(env.el('skinbtn').getAttribute('aria-expanded'), 'false');
});

test('Klikk på et valg bytter skin og lukker menyen', () => {
  const { env } = load({ now: NOON, ...light });
  env.el('skinbtn').click();
  env.el('skinmenu').dispatch('click', { target: { closest: () => ({ dataset: { skin: 'rainbow' } }) } });
  assert.equal(skinOf(env), 'rainbow');
  assert.equal(env.el('skinmenu').hidden, true);
});

test('Escape i menyen lukker den', () => {
  const { env } = load({ now: NOON, ...light });
  env.el('skinbtn').click();
  env.el('skinmenu').dispatch('keydown', { key: 'Escape' });
  assert.equal(env.el('skinmenu').hidden, true);
});

test('Piltastene blar ikke dag mens menyen er åpen, men gjør det når den er lukket', () => {
  const { env, api } = load({ now: NOON, ...light });
  const d0 = `${api.day.y}-${api.day.m}-${api.day.d}`;
  env.el('skinbtn').click();
  key(env, 'ArrowRight'); // én tast om gangen: høyre og venstre ville opphevet hverandre
  assert.equal(`${api.day.y}-${api.day.m}-${api.day.d}`, d0);
  key(env, 'ArrowLeft');
  assert.equal(`${api.day.y}-${api.day.m}-${api.day.d}`, d0);
  env.el('skinbtn').click();
  key(env, 'ArrowRight');
  assert.notEqual(`${api.day.y}-${api.day.m}-${api.day.d}`, d0);
});

test('Skin-knappen står ved siden av (i) øverst til venstre', () => {
  const brand = /<div class="brandrow">([\s\S]*?)<div class="skinmenu"/.exec(src)[1];
  assert.ok(brand.indexOf('id="infobtn"') > brand.indexOf('class="brand"'));
  assert.ok(brand.indexOf('id="skinbtn"') > brand.indexOf('id="infobtn"'));
  assert.match(brand, /aria-label="Velg skin"/);
});

// ---------- Siden: samsvar mellom tidlig skript, tabell og CSS ----------
test('Det tidlige skriptet i <head> kjenner de samme skinene og theme-color som appen', () => {
  const { api } = load({ now: NOON });
  const head = src.slice(0, src.indexOf('</head>'));
  const ids = /\^\(([a-z|]+)\)\$/.exec(head)[1].split('|');
  assert.deepEqual(ids, [...api.SKINS].map(k => k.id).sort((a, b) => ids.indexOf(a) - ids.indexOf(b)));
  assert.equal(ids.length, 5);
  for (const k of api.SKINS) assert.ok(new RegExp(`${k.id}:"${k.bar}"`, 'i').test(head), 'theme-color for ' + k.id);
});

test('Én theme-color-meta med id, ingen gamle mediaversjoner', () => {
  assert.equal((src.match(/<meta name="theme-color"/g) || []).length, 1);
  assert.match(src, /<meta name="theme-color" content="#ECEFF4" id="themecolor">/);
});

test('Info-vinduet forklarer skins', () => {
  assert.match(src, /<li><b>Skin:<\/b> trykk på paletten/);
});

// ---------- Fargene i CSS ----------
const TOKENS = ['bg', 'surface', 'ink', 'muted', 'line', 'sun', 'sun-soft', 'moon', 'moon-soft', 'night', 'winter', 'winter-soft', 'err', 'bgimg'];
function block(sel) {
  const i = src.indexOf(sel + '{'); assert.ok(i >= 0, 'fant ikke ' + sel);
  const body = src.slice(i + sel.length + 1, src.indexOf('}', i)).replace(/\s*$/, '') + ';'; // siste token har ikke alltid semikolon
  return Object.fromEntries([...body.matchAll(/--([a-z-]+):((?:[^;()]|\([^)]*(?:\([^)]*\)[^)]*)*\))*);/g)].map(m => [m[1], m[2].trim()]));
}
const SK = {
  light: block(':root'), dark: block(':root[data-skin="dark"]'), himmel: block(':root[data-skin="himmel"]'),
  solnedgang: block(':root[data-skin="solnedgang"]'), rainbow: block(':root[data-skin="rainbow"]'),
};
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const hexes = v => [...String(v).matchAll(/#[0-9a-fA-F]{6}\b/g)].map(m => m[0]);

test('Hvert skin definerer alle fargetokens', () => {
  for (const [name, t] of Object.entries(SK)) {
    if (name === 'light') continue; // Lys er standardverdiene i :root, og vises uten egen blokk
    for (const k of TOKENS) assert.ok(k in t || (name === 'dark' && k === 'bgimg'), `${name} mangler --${k}`);
  }
  for (const k of TOKENS) assert.ok(k in SK.light, `standard (Lys) mangler --${k}`);
});

test('Mørk er uendret fra før: samme farger som da appen bare hadde lys og mørk modus', () => {
  const orig = { bg: '#0E1320', surface: '#161D2C', ink: '#E5E8EF', muted: '#8C95A8', line: '#283246', sun: '#F0A23C', 'sun-soft': '#3A2C1C',
    moon: '#A9B7E0', 'moon-soft': '#262F48', night: '#121827', winter: '#63B4EE', 'winter-soft': '#1B2C40' };
  for (const [k, v] of Object.entries(orig)) assert.equal(SK.dark[k], v, '--' + k);
});

test('Mørk uten valgt skin (system) har samme farger som valgt Mørk', () => {
  const i = src.indexOf('@media (prefers-color-scheme: dark){ :root:not([data-skin]){');
  assert.ok(i > 0);
  const body = src.slice(i, src.indexOf('}}', i));
  for (const k of TOKENS.filter(t => t !== 'bgimg')) assert.ok(new RegExp(`--${k}:${SK.dark[k].replace(/[#.]/g, '\\$&')};`).test(body), '--' + k);
});

test('Kontrast: tekst og farger er lesbare i hvert skin (WCAG 2.x)', () => {
  assert.equal(hexes(SK.himmel.bgimg).length, 4);
  assert.equal(hexes(SK.solnedgang.bgimg).length, 4);
  assert.equal(hexes(SK.rainbow.bgimg).length, 7);
  const fails = [];
  const chk = (skin, what, fg, bg, min) => { const r = cr(fg, bg); if (r < min) fails.push(`${skin}: ${what} ${r.toFixed(2)} < ${min}`); };
  for (const [n, t] of Object.entries(SK)) {
    const stops = [t.bg, ...hexes(t.bgimg)];
    for (const g of [t.surface, ...stops]) { chk(n, `ink på ${g}`, t.ink, g, 7); chk(n, `muted på ${g}`, t.muted, g, 4.5); }
    chk(n, 'ink på sun-soft', t.ink, t['sun-soft'], 7); chk(n, 'ink på moon-soft', t.ink, t['moon-soft'], 7);
    if (n !== 'dark') chk(n, 'muted på moon-soft', t.muted, t['moon-soft'], 4.5); // Mørk er uendret og ligger på 4,4
    chk(n, 'sun på sun-soft (merke)', t.sun, t['sun-soft'], 4.5);
    for (const a of ['sun', 'moon', 'winter']) {
      chk(n, `${a} på surface`, t[a], t.surface, 4.5);
      for (const g of stops) chk(n, `${a} på ${g}`, t[a], g, 3);
    }
    chk(n, 'surface på moon (knapper og valgt dag)', t.surface, t.moon, 4.5);
    chk(n, 'err på surface', t.err, t.surface, 4.5);
    chk(n, 'winter på winter-soft', t.winter, t['winter-soft'], 3);
  }
  assert.deepEqual(fails, []);
});

test('Kontrast: Rainbow-diagrammene (mørk lilla med regnbue) er lesbare', () => {
  const i = src.indexOf(':root[data-skin="rainbow"] .svgwrap{');
  const body = src.slice(i, src.indexOf('}\n', i));
  const t = Object.fromEntries([...body.matchAll(/--([a-z-]+):(#[0-9A-Fa-f]{6});/g)].map(m => [m[1], m[2]]));
  for (const k of ['surface', 'ink', 'muted', 'line', 'sun', 'moon', 'winter']) assert.ok(t[k], 'mangler --' + k);
  const mix = (fg, a, bg) => '#' + [1, 3, 5].map(j => Math.round(parseInt(fg.slice(j, j + 2), 16) * a + parseInt(bg.slice(j, j + 2), 16) * (1 - a)).toString(16).padStart(2, '0')).join('');
  const alpha = +/rgba\(255,230,0,([\d.]+)\)/.exec(body)[1];
  const worst = ['#ff0000', '#ff8a00', '#ffe600', '#14e81e', '#00c8ff', '#0050ff', '#8b00ff'].map(b => mix(b, alpha, t.surface));
  assert.ok(alpha <= 0.31, 'båndene må være svake nok for lesbar tekst, alfa ' + alpha);
  assert.ok(cr(t.ink, t.surface) >= 7 && cr(t.muted, t.surface) >= 4.5);
  for (const m of worst) assert.ok(cr(t.muted, m) >= 4.5, 'tekst på bånd ' + m);
  for (const a of ['sun', 'moon', 'winter']) assert.ok(cr(t[a], t.surface) >= 4.5, a);
  assert.ok(cr(t.sun, worst[2]) >= 3 && cr(t.moon, worst[2]) >= 3, 'kurvene mot det lyseste båndet');
  assert.ok(cr(t.line, t.surface) >= 1.5, 'rutenettet synes');
});

test('Rainbow bruker Comic Sans med skrifter som reserve, og ingen skriftfont som «cursive»', () => {
  assert.match(SK.rainbow.display, /^"Comic Sans MS"/);
  assert.match(SK.rainbow.body, /^"Comic Sans MS"/);
  assert.ok(!/cursive/.test(SK.rainbow.display + SK.rainbow.body));
  assert.match(src, /family=Comic\+Neue/);
});

test('Ingen faste fargekoder i appens skript: diagrammene bruker bare tokens', () => {
  const script = src.slice(src.lastIndexOf('<script>'));
  const bad = [...script.matchAll(/["'`]#[0-9a-fA-F]{3,6}["'`]/g)].map(m => m[0])
    .filter(c => !/^["'`]#(0E1320|8ECBF6|ECEFF4|140D2B|FFC2E2|F0A23C|A9B7E0|9E4A00|2F4FA3|A65A10|4F5F92|FFB04D|CDBBFF|B04800|C4136F|EEF7FD|6E2A50)/i.test(c));
  assert.deepEqual(bad, []);
});
