import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ICONS } from '../src/icons.js';
import { WARDROBE } from '../src/wardrobe.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the page and the code have no emojis', () => {
  const sources = readdirSync(new URL('../src', import.meta.url)).map((name) => `src/${name}`);
  for (const path of ['index.html', ...sources]) {
    // Some emojis are plain characters without a colour, such as the play triangle.
    const found = read(path).match(/\p{Emoji_Presentation}|[\uFE0F\u25B6\u23F1\u{1F000}-\u{1FAFF}]/gu);
    assert.equal(found, null, path);
  }
});

test('every icon that is asked for exists', () => {
  const findAll = (path, pattern) => [...read(path).matchAll(pattern)].map((match) => match[1]);
  const inPage = findAll('index.html', /data-icon="([^"]+)"/g);
  const inCode = ['src/ui.js', 'src/builder-ui.js'].flatMap((path) => [
    ...findAll(path, /(?:icon: |createIcon\(|drawIcon\(|\[\[|=> \[)'([^']+)'/g),
    ...findAll(path, /_ICONS = \{(.+)\}/g).flatMap((map) => [...map.matchAll(/: '([^']+)'/g)].map((match) => match[1])),
  ]);
  const items = Object.values(WARDROBE).flat().map(({ icon }) => icon);
  assert.ok(inPage.length > 0 && inCode.length > 0);
  for (const name of [...inPage, ...inCode, ...items]) assert.ok(Object.hasOwn(ICONS, name), name);
});

test('the drawings are complete and need nothing from outside', () => {
  for (const [name, svg] of Object.entries(ICONS)) {
    assert.match(svg, /^<svg [^>]+>.+<\/svg>$/s, name);
    assert.doesNotMatch(svg, /undefined|NaN|href|url\(/, name);
  }
});
