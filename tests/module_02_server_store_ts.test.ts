import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('StyleMatrix module server/store.ts exists and is non-empty', () => {
  const target = path.resolve('server/store.ts');
  assert.ok(fs.existsSync(target));
  const body = fs.readFileSync(target, 'utf8').trim();
  assert.ok(body.length > 0);
});
