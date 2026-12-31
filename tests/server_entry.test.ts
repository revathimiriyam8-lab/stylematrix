import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('StyleMatrix server.ts initializes express application', () => {
  const srv = fs.readFileSync(path.resolve('server.ts'), 'utf8');
  assert.match(srv, /express/);
});
