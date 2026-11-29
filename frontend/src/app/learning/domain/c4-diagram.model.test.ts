import test from 'node:test';
import assert from 'node:assert/strict';
import { C4_DIAGRAMS, computeEdgeGeometry } from './c4-diagram.model';

test('All C4 diagrams have valid node IDs, edge references, and drill-down targets', () => {
  const diagramIds = new Set(C4_DIAGRAMS.map((d) => d.id));
  assert.equal(C4_DIAGRAMS.length, 5);

  for (const diagram of C4_DIAGRAMS) {
    const nodeMap = new Map(diagram.nodes.map((n) => [n.id, n]));
    assert.ok(nodeMap.size >= 4, `${diagram.id} should have at least 4 nodes`);

    for (const node of diagram.nodes) {
      if (node.drillDownTo) {
        assert.ok(
          diagramIds.has(node.drillDownTo),
          `Invalid drillDownTo target ${node.drillDownTo} in ${diagram.id}`,
        );
      }
    }

    for (const edge of diagram.edges) {
      const from = nodeMap.get(edge.from);
      const to = nodeMap.get(edge.to);
      assert.ok(from, `Missing source node ${edge.from} in ${diagram.id}`);
      assert.ok(to, `Missing target node ${edge.to} in ${diagram.id}`);
      const geom = computeEdgeGeometry(from, to, edge.curveOffset ?? 0);
      assert.ok(geom.path.startsWith('M '), 'SVG path should start with M');
      assert.ok(Number.isFinite(geom.labelX) && Number.isFinite(geom.labelY));
    }
  }
});
