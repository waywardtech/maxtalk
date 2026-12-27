const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');

const scope = 'https://example.test/max/';
function worker() {
  const events = {};
  const saved = new Set();
  const deleted = [];
  const cache = {
    async match(key) { return saved.has(new URL(key, scope).href); },
    async addAll(paths) { paths.forEach(path => saved.add(new URL(path, scope).href)); }
  };
  const caches = {
    open: async () => cache,
    match: async (key, options) => {
      assert.ok(options.cacheName.startsWith('cattalk:' + scope));
      return cache.match(key);
    },
    keys: async () => ['cattalk:' + scope + ':old', 'cattalk:https://example.test/other/:old'],
    delete: async key => deleted.push(key)
  };
  const self = {
    registration: { scope }, location: new URL(scope), skipWaiting() {},
    clients: { claim() {} }, addEventListener(type, fn) { events[type] = fn; }
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../app/sw.js'), 'utf8'), { self, caches, URL });
  function dispatch(type, event = {}) {
    let promise;
    const capture = value => { promise = value; };
    events[type]({ ...event, waitUntil: capture, respondWith: capture });
    return promise;
  }
  async function check() {
    let ready;
    await dispatch('message', { data: { type: 'CHECK_OFFLINE' }, ports: [{ postMessage(r) { ready = r.ready; } }] });
    return ready;
  }
  return { saved, deleted, dispatch, check, cache };
}

test('repair missing assets on retry without clearing working copies', async () => {
  const w = worker();
  await w.dispatch('install');
  assert.ok(w.saved.delete(scope + 'icon.svg'));
  const add = w.cache.addAll;
  w.cache.addAll = async () => { throw Error('offline'); };
  assert.equal(await w.check(), false);
  assert.ok(w.saved.has(scope + 'app.js'));
  w.cache.addAll = paths => { assert.deepEqual([...paths], ['./icon.svg']); return add(paths); };
  assert.equal(await w.check(), true);
  assert.ok(w.saved.has(scope + 'icon.svg'));
});

test('offline navigation uses this installation only', async () => {
  const w = worker();
  await w.dispatch('install');
  await w.dispatch('activate');
  assert.deepEqual(w.deleted, ['cattalk:' + scope + ':old']);
  function load(url, mode = 'navigate') {
    return w.dispatch('fetch', { request: { method: 'GET', url, mode } });
  }
  assert.equal(await load(scope + '?launch=home'), true);
  assert.equal(await load(scope + 'index.html?q=1'), true);
  assert.equal(load(scope + 'app.js?v=2', 'cors'), undefined);
  assert.equal(load(scope + 'different'), undefined);
  assert.equal(load('https://other.test/max/'), undefined);
});
