import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDocsGraph } from '../src/lib/docsGraph.ts';

test('uses real document links, deduplicates reciprocal edges and rejects missing pages', () => {
  const result = buildDocsGraph([
    { id: 'introduction', title: 'Intro', links: ['/docs/setup'], body: '[Setup](/docs/setup#install) [Missing](/docs/missing) `href="/docs/unused"`' },
    { id: 'setup.mdx', title: 'Setup', body: '<a href="/docs/">Home</a> [Self](/docs/setup) [External](https://example.com/docs/unused)' },
    { id: 'unused', title: 'Unused', body: '```md\n[Sample](/docs/setup)\n```' },
  ]);
  assert.equal(result.nodes.length, 3);
  assert.deepEqual(result.edges, [{ source: 'introduction', target: 'setup' }]);
});
