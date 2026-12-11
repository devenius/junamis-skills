import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from '../server.mjs';

const withServer = async (fn) => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    await fn(port);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
};

test('GET /health returns 200 with a JSON status', async () => {
  await withServer(async (port) => {
    const res = await fetch(`http://127.0.0.1:${port}/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/json');
    const body = await res.json();
    assert.equal(body.status, 'ok');
  });
});

test('an unknown route returns 404', async () => {
  await withServer(async (port) => {
    const res = await fetch(`http://127.0.0.1:${port}/missing`);
    assert.equal(res.status, 404);
  });
});
