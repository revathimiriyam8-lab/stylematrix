import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('StyleMatrix src/main.tsx mounts React application', () => {
  const main = fs.readFileSync(path.resolve('src/main.tsx'), 'utf8');
  assert.match(main, /createRoot/);
});
