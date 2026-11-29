import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveDocHref } from './doc-link.resolver';

test('resolveDocHref resolves sibling docs and parent C4 docs', () => {
  assert.deepEqual(
    resolveDocHref('docs/study/06-angular-ddd-essentials.md', './03-ddd-essentials.md'),
    { kind: 'doc', path: 'docs/study/03-ddd-essentials.md' },
  );
  assert.deepEqual(
    resolveDocHref('docs/study/06-angular-ddd-essentials.md', '../c4-3-components.md'),
    { kind: 'doc', path: 'docs/c4-3-components.md' },
  );
});

test('resolveDocHref resolves backend and frontend TypeScript source files', () => {
  assert.deepEqual(
    resolveDocHref(
      'docs/study/06-angular-ddd-essentials.md',
      '../../src/shared/domain/value-objects/money.vo.ts',
    ),
    { kind: 'source', path: 'src/shared/domain/value-objects/money.vo.ts' },
  );
  assert.deepEqual(
    resolveDocHref(
      'docs/study/06-angular-ddd-essentials.md',
      '../../frontend/src/app/order/domain/order-status.vo.ts',
    ),
    { kind: 'source', path: 'frontend/src/app/order/domain/order-status.vo.ts' },
  );
});

test('resolveDocHref allows https URLs and blocks unsafe schemes and traversal', () => {
  assert.deepEqual(
    resolveDocHref('docs/README.md', 'https://angular.dev/guide/signals'),
    { kind: 'external', url: 'https://angular.dev/guide/signals' },
  );
  assert.deepEqual(
    resolveDocHref('docs/README.md', 'javascript:alert(1)'),
    { kind: 'blocked' },
  );
  assert.deepEqual(
    resolveDocHref('docs/README.md', '../../etc/passwd'),
    { kind: 'blocked' },
  );
  assert.deepEqual(
    resolveDocHref('docs/README.md', '../.env'),
    { kind: 'blocked' },
  );
});
