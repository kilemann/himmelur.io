'use strict';
/* Faner (v1.12): I dag, Lys og Solbanen (id «aar», beholdt så lagret fanevalg fortsatt virker). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { load, HTML } = require('./load');
const now = Date.UTC(2026, 9, 26, 12), KEY = 'himmelur.tab';
const src = fs.readFileSync(HTML, 'utf8');
const visible = env => ['dag', 'lys', 'aar', 'kart'].filter(k => !env.el('p-' + k).hidden);
const current = env => ['dag', 'lys', 'aar', 'kart'].filter(k => env.el('tab-' + k).getAttribute('aria-current') === 'page');

test('Starter på I dag, og nøyaktig én fane er synlig og merket', () => {
  const { env } = load({ now });
  assert.deepEqual(visible(env), ['dag']); assert.deepEqual(current(env), ['dag']);
});

test('Klikk bytter fane og lagrer valget, og valget brukes ved neste besøk', () => {
  const { env } = load({ now });
  for (const k of ['aar', 'lys', 'dag', 'lys']) {
    env.el('tab-' + k).click();
    assert.deepEqual(visible(env), [k]); assert.deepEqual(current(env), [k]); assert.equal(env.storage.get(KEY), k);
  }
  assert.deepEqual(visible(load({ now, storage: { [KEY]: 'aar' } }).env), ['aar']);
});

test('Ugyldig lagret fane gir I dag, og lagring som feiler stopper ikke byttet', () => {
  for (const v of ['', 'x', '__proto__']) assert.deepEqual(visible(load({ now, storage: { [KEY]: v } }).env), ['dag']);
  const { env } = load({ now, storageFails: true });
  env.el('tab-lys').click(); assert.deepEqual(visible(env), ['lys']);
});

test('Diagrammene tegnes i riktig bredde når fanen vises', () => {
  const { env } = load({ now }), w = id => env.el(id).getAttribute('viewBox').split(' ')[2];
  env.el('pathChart').parentNode = { clientWidth: 340 }; env.el('twBar').parentNode = { clientWidth: 330 };
  env.el('tab-aar').click(); assert.equal(w('pathChart'), '340');
  env.el('tab-lys').click(); assert.equal(w('twBar'), '330');
});

test('Valgt dato beholdes mellom fanene, og piltastene blar dag i alle', () => {
  const { env, api } = load({ now });
  api.pickDate(2026, 6, 10);
  let d = 10;
  for (const k of ['lys', 'aar', 'dag']) {
    env.el('tab-' + k).click(); assert.equal(api.day.d, d);
    env.document.dispatch('keydown', { key: 'ArrowRight' }); assert.equal(api.day.d, ++d);
    assert.deepEqual(visible(env), [k]);
  }
});

test('Innholdet ligger i riktig fane, og årsslideren og «Tilbake til i dag» er felles for alle', () => {
  const at = id => src.indexOf(`id="${id}"`), [p1, p2, p3, end] = ['p-dag', 'p-lys', 'p-aar', 'info'].map(at);
  for (const id of ['chart', 'sRows', 'mRows']) assert.ok(at(id) > p1 && at(id) < p2, id);
  assert.ok(at('twRows') > p2 && at('twRows') < p3);
  for (const id of ['pathChart', 'sbCards']) assert.ok(at(id) > p3 && at(id) < end, id);
  for (const id of ['yslider', 'reset']) assert.ok(at(id) > at('timebtn') && at(id) < at('tabs'), id);
  assert.ok(at('tabs') < p1);
});
