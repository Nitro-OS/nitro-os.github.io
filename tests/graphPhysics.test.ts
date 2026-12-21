import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialGraphPoints,
  simulateGraph,
  type Points,
} from '../src/lib/graphPhysics.ts';

test('physics handles an empty graph and pins dragged nodes', () => {
  assert.deepEqual(createInitialGraphPoints([]), {});
  assert.equal(simulateGraph([], [], {}, {}), 0);

  const nodes = [
    { id: 'a', title: 'A' },
    { id: 'b', title: 'B' },
  ];
  const edges = [{ source: 'a', target: 'b' }];
  const points = createInitialGraphPoints(nodes);
  const velocity: Points = { a: { x: 1, y: 2 }, b: { x: 0, y: 0 } };
  const pinnedBefore = { ...points.a };

  const energy = simulateGraph(nodes, edges, points, velocity, 'a');

  assert.equal(Number.isFinite(energy), true);
  assert.deepEqual(velocity.a, { x: 0, y: 0 });
  assert.deepEqual(points.a, pinnedBefore);
  assert.notDeepEqual(points.b, pinnedBefore);
});
