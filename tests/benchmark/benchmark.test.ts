import { describe, it, expect } from 'vitest';
import path from 'path';
import { runBenchmark } from '../../src/benchmark/runner.js';

describe('Benchmark Suite: End-to-End Metrics Validation', () => {
  const testProjectDir = path.resolve('test-project');

  it('should run end-to-end benchmark and meet all precision, recall, and compression targets', async () => {
    const report = await runBenchmark(testProjectDir);

    expect(report.filesCount).toBeGreaterThanOrEqual(11);
    expect(report.graphNodesCount).toBeGreaterThanOrEqual(11);
    expect(report.graphMatchRate).toBe(1.0);
    expect(report.impactPrecision).toBe(1.0);
    expect(report.impactRecall).toBe(1.0);
    expect(report.architectureAccuracy).toBe(1.0);
    expect(report.dependencyAccuracy).toBe(1.0);
    expect(report.compressionRatio).toBeGreaterThan(1.0);
    expect(report.incrementalScanTimeMs).toBeLessThan(report.fullScanTimeMs + 50);
  });
});
