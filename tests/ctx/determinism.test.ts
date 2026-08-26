import { describe, it, expect } from 'vitest';
import path from 'path';
import crypto from 'crypto';
import { IncrementalScanner } from '../../src/cache/incremental.js';

describe('.ctx Serialization: Determinism & Hash Stability', () => {
  const testProjectDir = path.resolve('test-project');

  it('should produce byte-for-byte identical output across repeated scans', () => {
    const scanner = new IncrementalScanner(testProjectDir);

    const hashes: string[] = [];
    const contents: string[] = [];

    for (let i = 0; i < 5; i++) {
      const result = scanner.scan(true);
      const hash = crypto.createHash('sha256').update(result.context.content).digest('hex');
      hashes.push(hash);
      contents.push(result.context.content);
    }

    // All hashes must be identical
    const firstHash = hashes[0];
    for (const h of hashes) {
      expect(h).toBe(firstHash);
    }

    const firstContent = contents[0];
    for (const c of contents) {
      expect(c).toBe(firstContent);
    }
  });
});
