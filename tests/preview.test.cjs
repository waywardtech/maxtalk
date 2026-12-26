const assert = require('node:assert/strict');
const { test } = require('node:test');
const http = require('node:http');
const { once } = require('node:events');
const serve = require('../server.cjs');

test('preview stays available after invalid filenames and serves PWA assets', async t => {
  const server = http.createServer(serve);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  for (const [path, status] of [['/%00', 400], ['/%ZZ', 400], ['/missing', 404]]) {
    const response = await fetch(origin + path);
    assert.equal(response.status, status);
    await response.text();
  }
  for (const [path, type] of [['/', 'text/html'], ['/manifest.webmanifest', 'application/manifest+json'], ['/sw.js', 'text/javascript']]) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), type);
    assert.ok((await response.text()).length);
  }
});
