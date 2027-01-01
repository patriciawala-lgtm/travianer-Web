import test from 'node:test';
import assert from 'node:assert/strict';

test('walks the comic hero through intermediate positions to the selected stop', async () => {
  const listeners = {};
  const storage = new Map();
  const frames = new Map();
  const classes = new Set();
  let nextFrame = 1;
  const hero = {
    style: {},
    classList: {
      add: (name) => classes.add(name),
      toggle: (name, force) => force ? classes.add(name) : classes.delete(name)
    }
  };
  const app = {
    innerHTML: '',
    addEventListener(type, handler) {
      listeners[type] = handler;
    }
  };

  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      querySelector: (selector) => {
        if (selector === '#app') return app;
        if (selector === '#hero-character') return hero;
        return null;
      }
    }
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
      confirm: () => true,
      matchMedia: () => ({ matches: false }),
      requestAnimationFrame: (callback) => {
        const id = nextFrame++;
        frames.set(id, callback);
        return id;
      },
      cancelAnimationFrame: (id) => frames.delete(id)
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
  listeners.submit({
    target: {
      id: 'start-form',
      values: { name: 'Robin', profession: 'waldlaeufer' }
    },
    preventDefault: () => {}
  });

  const click = (dataset) => {
    listeners.click({ target: { closest: () => ({ dataset, disabled: false }) } });
  };
  const step = (time) => {
    const callbacks = [...frames.values()];
    frames.clear();
    callbacks.forEach((callback) => callback(time));
  };

  click({ action: 'walk-to', stop: 'wood' });
  assert.equal(frames.size, 1);
  step(0);
  assert.equal(classes.has('is-walking'), true);
  step(200);
  assert.notEqual(hero.style.left, '24%');
  step(1000);

  assert.equal(hero.style.left, '24%');
  assert.equal(hero.style.top, '55%');
  assert.equal(frames.size, 0);
  assert.match(app.innerHTML, /Der Wald raschelt!/);
  assert.match(app.innerHTML, /left: 24%/);
  assert.doesNotMatch(app.innerHTML, /hero-character is-walking/);

  click({ action: 'gather' });
  const saved = JSON.parse(storage.get('dorfpfad-save-v2'));
  assert.equal(saved.resources.wood, 7);

  const firstLength = Math.hypot(38 - 24, 72 - 55);
  const secondLength = Math.hypot(52 - 38, 54 - 72);
  const duration = Math.max(450, Math.min(3000, (firstLength + secondLength) * 35));
  click({ action: 'walk-to', stop: 'grain' });
  step(5000);
  step(5000 + duration / 2);
  assert.ok(Number.parseFloat(hero.style.left) > 38);
  step(5000 + duration + 100);
  assert.equal(hero.style.left, '52%');
  assert.equal(hero.style.top, '54%');
  assert.match(app.innerHTML, /Goldige Halme!/);
});
