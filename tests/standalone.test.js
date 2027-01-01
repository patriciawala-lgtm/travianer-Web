import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const html = readFileSync(new URL('../dorfpfad.html', import.meta.url), 'utf8');
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/i);

test('builds one self-contained playable HTML file', () => {
  assert.match(html, /<style>/);
  assert.doesNotMatch(html, /<script[^>]*\bsrc\s*=/i);
  assert.doesNotMatch(html, /<link[^>]*rel="stylesheet"/i);
  assert.ok(scriptMatch);
  assert.doesNotMatch(scriptMatch[1], /^import\s/m);
  assert.doesNotMatch(scriptMatch[1], /^export\s/m);

  const listeners = {};
  const storage = new Map();
  const app = {
    innerHTML: '',
    addEventListener(type, handler) {
      listeners[type] = handler;
    }
  };
  const context = {
    document: { querySelector: (selector) => selector === '#app' ? app : null },
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key)
    },
    window: {
      clearTimeout: () => {},
      setTimeout: () => 1,
      confirm: () => true
    },
    FormData: class {
      constructor(form) {
        this.form = form;
      }

      get(key) {
        return this.form.values[key];
      }
    },
    structuredClone
  };

  runInNewContext(scriptMatch[1], context);
  assert.match(app.innerHTML, /Abenteuer starten/);

  listeners.submit({
    target: {
      id: 'start-form',
      values: { name: 'Robin', profession: 'handwerker' }
    },
    preventDefault: () => {}
  });
  assert.match(app.innerHTML, /Willkommen, Robin!/);

  listeners.click({
    target: {
      closest: () => ({ dataset: { action: 'walk-to', stop: 'wood' }, disabled: false })
    }
  });
  assert.match(app.innerHTML, /Der Wald raschelt!/);

  listeners.click({
    target: {
      closest: () => ({ dataset: { action: 'gather' }, disabled: false })
    }
  });

  const saved = JSON.parse(storage.get('dorfpfad-save-v2'));
  assert.equal(saved.resources.wood, 5);
  assert.equal(saved.actions, 5);
  assert.equal(saved.version, 2);
  assert.match(app.innerHTML, /\+3 Holz/);

  listeners.click({
    target: {
      closest: () => ({ dataset: { action: 'tab', tab: 'quests' }, disabled: false })
    }
  });
  assert.match(app.innerHTML, /Ankunft in Dorfpfad/);
  assert.match(app.innerHTML, /Die Koboldnächte/);

  listeners.click({
    target: {
      closest: () => ({ dataset: { action: 'tab', tab: 'rewards' }, disabled: false })
    }
  });
  assert.match(app.innerHTML, /Prämienladen/);
});
