import { describe, it, expect } from 'vitest';
import path from 'path';
import { IncrementalScanner } from '../../src/cache/incremental.js';
import { ImpactAnalyzer } from '../../src/graph/impact-analyzer.js';

describe('Graph Robustness: Circular & Cyclical Dependencies', () => {
  const circularDir = path.resolve('tests/fixtures/circular');

  it('should scan cyclic graphs without crashing or infinite recursion', () => {
    const scanner = new IncrementalScanner(circularDir);
    const result = scanner.scan(true);
    const graph = result.graph;

    expect(graph.nodes.size).toBe(3);
    expect(graph.edges.length).toBe(3);

    expect(graph.edges.some(e => e.from === 'node-a.ts' && e.to === 'node-b.ts')).toBe(true);
    expect(graph.edges.some(e => e.from === 'node-b.ts' && e.to === 'node-c.ts')).toBe(true);
    expect(graph.edges.some(e => e.from === 'node-c.ts' && e.to === 'node-a.ts')).toBe(true);
  });

  it('should perform impact analysis on circular graphs safely without infinite loops', () => {
    const scanner = new IncrementalScanner(circularDir);
    const result = scanner.scan(false);
    const impactAnalyzer = new ImpactAnalyzer(result.graph);

    const impact = impactAnalyzer.analyzeImpact('node-a.ts');

    // Changing node-a affects all nodes reachable through the cycle
    expect(impact.affectedFiles).toEqual(expect.arrayContaining(['node-c.ts', 'node-b.ts']));
    expect(impact.affectedFiles.length).toBeGreaterThanOrEqual(2);
  });
});
