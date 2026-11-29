import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveConfinedRepoFile } from './repo-file.guard';

const root = process.cwd();

test('resolveConfinedRepoFile allows valid docs and source files', () => {
  const doc = resolveConfinedRepoFile(root, 'docs/README.md', 'doc');
  assert.ok(doc);
  assert.equal(doc.relativePath, 'docs/README.md');

  const src = resolveConfinedRepoFile(
    root,
    'src/shared/domain/value-objects/money.vo.ts',
    'source',
  );
  assert.ok(src);
  assert.equal(src.relativePath, 'src/shared/domain/value-objects/money.vo.ts');

  const fe = resolveConfinedRepoFile(
    root,
    'frontend/src/app/order/domain/order-status.vo.ts',
    'source',
  );
  assert.ok(fe);
  assert.equal(fe.relativePath, 'frontend/src/app/order/domain/order-status.vo.ts');
});

test('resolveConfinedRepoFile blocks traversal, secrets, and non-allowlisted paths', () => {
  assert.equal(resolveConfinedRepoFile(root, '../etc/passwd', 'source'), null);
  assert.equal(resolveConfinedRepoFile(root, 'docs/../../.env', 'doc'), null);
  assert.equal(resolveConfinedRepoFile(root, '.env.example', 'source'), null);
  assert.equal(resolveConfinedRepoFile(root, 'package.json', 'source'), null);
  assert.equal(resolveConfinedRepoFile(root, 'data/customers.json', 'source'), null);
  assert.equal(
    resolveConfinedRepoFile(root, 'src/main.ts', 'doc'),
    null,
  );
  assert.equal(resolveConfinedRepoFile(root, 'docs/README.md\0.txt', 'doc'), null);
});
