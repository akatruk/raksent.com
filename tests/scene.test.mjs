import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../applications/website/public/scene.js', import.meta.url), 'utf8');

function setup({ calm = false, page = true } = {}) {
  const requested = [];
  const classes = new Set();
  const canvas = { getContext: type => { requested.push(type); return null; } };
  const journey = { querySelector: () => canvas, classList: { add: name => classes.add(name) } };
  const window = { matchMedia: () => ({ matches: calm }) };
  runInNewContext(source, { window, document: { querySelector: () => page ? journey : null } });
  return { requested, classes };
}

test('the page keeps its static layout when WebGL 2 is unavailable', () => {
  const { requested, classes } = setup();
  assert.deepEqual(requested, ['webgl2']);
  assert.equal(classes.size, 0);
});

test('reduced motion never starts the scene', () => {
  const { requested, classes } = setup({ calm: true });
  assert.equal(requested.length, 0);
  assert.equal(classes.size, 0);
});

test('pages without the scene still initialize', () => {
  assert.doesNotThrow(() => setup({ page: false }));
});
