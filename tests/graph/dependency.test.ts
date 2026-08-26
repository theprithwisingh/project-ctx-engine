import { describe, it, expect } from 'vitest';
import path from 'path';
import { IncrementalScanner } from '../../src/cache/incremental.js';
import { TEST_PROJECT_EXPECTED_EDGES } from '../../src/benchmark/golden-questions.js';

describe('Graph Correctness: Dependency Graph Topology', () => {
  const testProjectDir = path.resolve('test-project');

  it('should scan test-project and match expected architecture topology', () => {
    const scanner = new IncrementalScanner(testProjectDir);
    const result = scanner.scan(true);

    const graph = result.graph;

    // Verify all key nodes exist
    expect(graph.nodes.has('src/users/user.controller.ts')).toBe(true);
    expect(graph.nodes.has('src/users/user.service.ts')).toBe(true);
    expect(graph.nodes.has('src/users/user.repository.ts')).toBe(true);
    expect(graph.nodes.has('src/auth/auth.controller.ts')).toBe(true);
    expect(graph.nodes.has('src/auth/auth.service.ts')).toBe(true);
    expect(graph.nodes.has('src/payments/payment.service.ts')).toBe(true);
    expect(graph.nodes.has('src/jobs/payment-webhook.job.ts')).toBe(true);

    // Verify layer classifications
    expect(graph.nodes.get('src/users/user.controller.ts')?.layer).toBe('controller');
    expect(graph.nodes.get('src/users/user.service.ts')?.layer).toBe('service');
    expect(graph.nodes.get('src/users/user.repository.ts')?.layer).toBe('repository');
    expect(graph.nodes.get('src/jobs/payment-webhook.job.ts')?.layer).toBe('job');

    // Compare with expected ground-truth edges
    const comparison = graph.compareWithExpected(TEST_PROJECT_EXPECTED_EDGES);

    expect(comparison.missingEdges).toEqual([]);
    expect(comparison.matched).toBe(TEST_PROJECT_EXPECTED_EDGES.length);
  });
});
