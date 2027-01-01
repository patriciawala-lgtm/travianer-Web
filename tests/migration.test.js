import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialState } from '../src/game/engine.js';

test('loads and migrates a legacy browser save', async () => {
  const storage = new Map();
  const legacy = createInitialState('Altheld', 'waldlaeufer');
  legacy.version = 1;
  legacy.claimedQuests = ['erstes-holz', 'erstes-essen'];
  delete legacy.claimedChapters;
  delete legacy.points;
  delete legacy.rewards;
  storage.set('dorfpfad-save-v1', JSON.stringify(legacy));

  const app = {
    innerHTML: '',
    addEventListener: () => {}
  };
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { querySelector: () => app }
  });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key)
    }
  });
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      clearTimeout: () => {},
      setTimeout: () => 1,
      confirm: () => true
    }
  });

  await import('../src/main.js');
  assert.match(app.innerHTML, /Willkommen, Altheld!/);
  assert.equal(storage.has('dorfpfad-save-v1'), false);

  const migrated = JSON.parse(storage.get('dorfpfad-save-v2'));
  assert.equal(migrated.version, 2);
  assert.deepEqual(migrated.claimedQuests, ['erstes-holz', 'erstes-essen']);
  assert.deepEqual(migrated.claimedChapters, ['ankunft']);
  assert.equal(migrated.rewards.title, 'Neuling');
});
