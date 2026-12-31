import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { STRINGS } from '../src/i18n.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const { en, fi } = STRINGS;

test('English and Finnish have the same texts', () => {
  assert.deepEqual(Object.keys(fi).sort(), Object.keys(en).sort());
});

test('no text is empty, and both languages have the same {placeholders}', () => {
  const placeholders = (text) => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const key of Object.keys(en)) {
    assert.ok(en[key].trim() && fi[key]?.trim(), key);
    assert.deepEqual(placeholders(fi[key]), placeholders(en[key]), key);
  }
});

test('every text that the page and the code ask for exists', () => {
  const inPage = [...read('index.html').matchAll(/data-i18n="([^"]+)"/g)];
  const inCode = readdirSync(new URL('../src', import.meta.url))
    .filter((name) => name.endsWith('.js'))
    .flatMap((name) => [...read(`src/${name}`).matchAll(/\bt\('([^']+)'/g)]);
  assert.ok(inPage.length > 0 && inCode.length > 0);
  for (const [, key] of [...inPage, ...inCode]) assert.ok(Object.hasOwn(en, key), key);
});
