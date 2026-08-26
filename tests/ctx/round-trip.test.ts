import { describe, it, expect } from 'vitest';
import path from 'path';
import { IncrementalScanner } from '../../src/cache/incremental.js';
import { deserializeContext } from '../../src/ctx/deserializer.js';

describe('.ctx Serialization: Round-Trip Deserialization & Integrity', () => {
  const testProjectDir = path.resolve('test-project');

  it('should serialize project to .ctx and reconstruct identical semantic graph via deserializer', () => {
    const scanner = new IncrementalScanner(testProjectDir);
    const result = scanner.scan(true);
    const originalGraph = result.graph;
    const ctxContent = result.context.content;

    // Deserialization
    const reconstructed = deserializeContext(ctxContent);

    // Verify Nodes match
    for (const [nodeId, node] of originalGraph.nodes) {
      const recNode = reconstructed.graph.nodes.get(nodeId);
      expect(recNode).toBeDefined();
      if (node.layer !== 'unknown') {
        expect(recNode?.layer).toBe(node.layer);
      }
    }

    // Verify Edges match
    for (const edge of originalGraph.edges) {
      const hasEdge = reconstructed.graph.edges.some(
        e => e.from === edge.from && e.to === edge.to
      );
      expect(hasEdge).toBe(true);
    }

    // Verify Schema Models match
    if (originalGraph.prismaSchema) {
      expect(reconstructed.graph.prismaSchema).toBeDefined();
      expect(reconstructed.graph.prismaSchema?.models.length).toBe(
        originalGraph.prismaSchema.models.length
      );
    }
  });
});
