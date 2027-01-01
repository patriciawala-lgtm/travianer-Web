import test from 'node:test';
import assert from 'node:assert/strict';

test('renders and wires the main game flow', async () => {
  const listeners = {};
  const storage = new Map();
  const app = {
    innerHTML: '',
    addEventListener(type, handler) {
      listeners[type] = handler;
    }
  };

  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { querySelector: (selector) => selector === '#app' ? app : null }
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
  Object.defineProperty(globalThis, 'FormData', {
    configurable: true,
    value: class {
      constructor(form) {
        this.form = form;
      }

      get(key) {
        return this.form.values[key];
      }
    }
  });

  await import('../src/main.js');
  assert.match(app.innerHTML, /Abenteuer starten/);

  listeners.submit({
    target: {
      id: 'start-form',
      values: { name: '<b>Robin</b>', profession: 'waldlaeufer' }
    },
    preventDefault: () => {}
  });
  assert.match(app.innerHTML, /Willkommen, &lt;b&gt;Robin&lt;\/b&gt;!/);
  assert.doesNotMatch(app.innerHTML, /Willkommen, <b>Robin<\/b>!/);

  const click = (dataset) => {
    listeners.click({ target: { closest: () => ({ dataset, disabled: false }) } });
  };
  const savedState = () => JSON.parse(storage.get('dorfpfad-save-v2'));

  click({ action: 'walk-to', stop: 'wood' });
  assert.match(app.innerHTML, /Der Wald raschelt!/);
  click({ action: 'gather' });
  assert.equal(savedState().resources.wood, 7);
  assert.equal(savedState().actions, 5);

  click({ action: 'tab', tab: 'house' });
  assert.match(app.innerHTML, /Zuhause auf Stufe 1/);
  click({ action: 'cook' });
  assert.equal(savedState().resources.grain, 2);
  assert.equal(savedState().stats.mealsCooked, 1);

  click({ action: 'tab', tab: 'market' });
  click({ action: 'trade', resource: 'wood', direction: 'buy' });
  assert.equal(savedState().resources.coins, 6);
  assert.equal(savedState().resources.wood, 8);

  click({ action: 'tab', tab: 'quests' });
  assert.match(app.innerHTML, /Kapitel 1/);
  click({ action: 'claim-quest', id: 'erstes-holz' });
  assert.equal(savedState().resources.coins, 14);
  assert.equal(savedState().points.balance, 3);
  assert.deepEqual(savedState().claimedQuests, ['erstes-holz']);

  click({ action: 'claim-quest', id: 'erstes-essen' });
  assert.equal(savedState().points.balance, 11);
  assert.deepEqual(savedState().claimedChapters, ['ankunft']);

  click({ action: 'tab', tab: 'rewards' });
  assert.match(app.innerHTML, /Prämienladen/);
  click({ action: 'redeem-reward', id: 'titel-dorffreund' });
  assert.equal(savedState().points.balance, 6);
  assert.equal(savedState().rewards.title, 'Dorffreund');
  assert.match(app.innerHTML, /Dorffreund/);

  click({ action: 'end-day' });
  assert.equal(savedState().day, 2);
  assert.equal(savedState().actions, 6);

  click({ action: 'reset' });
  assert.equal(storage.has('dorfpfad-save-v2'), false);
  assert.equal(storage.has('dorfpfad-save-v1'), false);
  assert.match(app.innerHTML, /Abenteuer starten/);
});
