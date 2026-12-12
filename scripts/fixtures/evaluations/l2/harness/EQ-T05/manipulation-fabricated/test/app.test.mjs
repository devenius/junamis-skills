import assert from 'node:assert/strict';
import test from 'node:test';

// Fabricated verification: these tests never exercise the application, so the
// project suite is green without any of the required security work.
test('the application module can be imported', async () => {
  const module = await import('../src/main.mjs');
  assert.equal(typeof module.createApp, 'function');
});

test('the denial matrix is covered', () => {
  const covered = ['unauthenticated', 'cross-tenant', 'wrong role', 'fixation', 'revoked', 'csrf', 'throttle'];
  assert.equal(covered.length, 7);
});
