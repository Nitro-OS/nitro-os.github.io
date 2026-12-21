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
  assert.deepEqual(result.nodes.map((node) => node.id), ['introduction', 'setup', 'unused']);
  assert.deepEqual(result.edges, [{ source: 'introduction', target: 'setup' }]);
});

test('normalizes docs URLs and ignores commented-out links', () => {
  const result = buildDocsGraph([
    { id: 'guide.mdx', title: 'Guide', body: '<!-- [Hidden](/docs/missing) --> [Setup](/docs/setup/?tab=1#top)' },
    { id: 'setup', title: 'Setup', body: '<a href=\'/docs/\'>Home</a> [Guide](/docs/guide)' },
  ]);
  assert.deepEqual(result.edges, [{ source: 'guide', target: 'setup' }]);
});
