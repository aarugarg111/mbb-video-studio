import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS } from '../screens/index.js';
import { icons } from '../src/icons.js';
import { readFileSync } from 'node:fs';

/* The Reports page, corrected against the wholesale demo at 3:16. The page
 * itself was already close; three things on it were not. */

const SHOP = { business: { name: 'BALAJI TRADING COMPANY' } };
const page = () => SCREENS['mbb-desktop-report-list'].render(SHOP, {});

test('Favourite is headed by a sparkle, not by the star its rows carry', () => {
  const html = page();
  const head = /<div class="rl-head">(.*?)<\/div>/s.exec(html);
  assert.ok(head, 'the first group has a heading');
  assert.match(head[1], /Favourite/);
  assert.equal(head[1].includes(icons.sparkle(9)), true);
  assert.equal(head[1].includes(icons.star(9)), false);
});

test('the rows keep their stars, which is a different mark', () => {
  const html = page();
  assert.match(html, /class="ico rl-star"/);
  /* Five favourites, five stars - the demo's own count. */
  assert.equal(html.match(/class="ico rl-star"/g).length, 5);
});

test('Daybook is in Favourite, which had four reports and room for five', () => {
  const html = page();
  /* Sliced on the group markup, not on the word "GST": GSTR-1 is a
     favourite, so the first "GST" in the page is inside this very group. */
  const cols = html.split('<div class="rl-col">');
  const fav = cols[1];
  assert.match(fav, /Favourite/);
  for (const r of ['Balance Sheet', 'Daybook', 'GSTR-1 (Sales)',
                   'Profit And Loss Report', 'Sales Summary']) {
    assert.ok(fav.includes(r), `${r} is a favourite`);
  }
});

test('a group heading sits in a band of its own', () => {
  const css = readFileSync(new URL('../kit/kit.css', import.meta.url), 'utf8');
  const rule = /\.rl-head \{([^}]*)\}/.exec(css);
  assert.ok(rule, '.rl-head is styled');
  assert.match(rule[1], /background: var\(--dsk-group\)/);
  /* Pulled out past the column's padding, or the band stops short of both
     edges and reads as a label rather than a header row. */
  assert.match(rule[1], /margin: -7px -9px/);
});

test('the Filter By pills are the app\'s own, in the app\'s order', () => {
  const html = page();
  const chips = [...html.matchAll(/<span class="rl-chip">([^<]*)<\/span>/g)].map(m => m[1]);
  assert.deepEqual(chips, ['Party', 'Category', 'Payment Collection', 'Item',
                           'Invoice Details', 'Summary']);
  assert.match(html, /class="rl-filter-k">Filter By</);
});

test('the sparkle is drawn, not borrowed from the star', () => {
  assert.notEqual(icons.sparkle(9), icons.star(9));
  assert.match(icons.sparkle(9), /^<svg/);
});
