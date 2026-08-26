import { describe, it, expect } from 'vitest';
import path from 'path';
import { IncrementalScanner } from '../../src/cache/incremental.js';
import { ImpactAnalyzer } from '../../src/graph/impact-analyzer.js';
import { TEST_PROJECT_EXPECTED_IMPACTS } from '../../src/benchmark/golden-questions.js';

describe('Retrieval & Impact: Precision, Recall & Blast Radius', () => {
  const testProjectDir = path.resolve('test-project');

  it('should achieve 100% precision and recall on impact analysis across modules', () => {
    const scanner = new IncrementalScanner(testProjectDir);
    const result = scanner.scan(true);
    const impactAnalyzer = new ImpactAnalyzer(result.graph);

    for (const [targetFile, expectedAffected] of Object.entries(TEST_PROJECT_EXPECTED_IMPACTS)) {
      const evaluation = impactAnalyzer.evaluateImpact(targetFile, expectedAffected);

      expect(evaluation.falsePositives).toEqual([]);
      expect(evaluation.falseNegatives).toEqual([]);
      expect(evaluation.precision).toBe(1.0);
      expect(evaluation.recall).toBe(1.0);
      expect(evaluation.f1Score).toBe(1.0);
    }
  });
});
