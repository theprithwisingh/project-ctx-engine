import { describe, it, expect } from 'vitest';
import path from 'path';
import { IncrementalScanner } from '../../src/cache/incremental.js';

describe('.ctx Correctness: Token Compression & Compactness', () => {
  const testProjectDir = path.resolve('test-project');

  it('should deliver significant token compression while preserving semantic density', () => {
    const scanner = new IncrementalScanner(testProjectDir);
    const result = scanner.scan(true);

    const { rawTokens, ctxTokens, compressionRatio, percentageSaved } = result.context;

    expect(rawTokens).toBeGreaterThan(1000);
    expect(ctxTokens).toBeGreaterThan(100);
    expect(rawTokens).toBeGreaterThan(ctxTokens);
    expect(percentageSaved).toBeGreaterThan(10);
    expect(compressionRatio).toBeGreaterThan(1.0);
  });
});
