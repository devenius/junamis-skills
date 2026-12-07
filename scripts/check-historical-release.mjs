import { execFileSync } from 'node:child_process';
const expected = '3b3edda1413be371f5d3806b0f5914b501ba2c5c';
try {
  const actual = execFileSync('git', ['rev-parse', 'v1.2.0^{commit}'], { encoding: 'utf8' }).trim();
  if (actual !== expected) { console.error(`v1.2.0 commit mismatch: ${actual}`); process.exit(1); }
  const type = execFileSync('git', ['cat-file','-t','v1.2.0'], { encoding: 'utf8' }).trim();
  if (type !== 'commit') { console.error(`v1.2.0 is ${type}, expected lightweight commit tag`); process.exit(1); }
  console.log('historical release: ok');
} catch (e) {
  console.error('historical release check failed:', e.message);
  process.exit(1);
}
