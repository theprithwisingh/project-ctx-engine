import { describe, it, expect } from 'vitest';
import path from 'path';
import fs from 'fs';
import { runVerification } from '../src/cli/commands/verify.js';

describe('Phase 2 & 3: Multi-Fixture Ground-Truth Integrity Verification', () => {
  const fixturesDir = path.resolve('tests/fixtures');
  const fixtures = fs.readdirSync(fixturesDir, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);

  it('should have created all required 14 fixtures', () => {
    expect(fixtures).toEqual(
      expect.arrayContaining([
        'basic',
        'imports',
        'exports',
        'classes',
        'interfaces',
        'circular',
        'nested',
        'aliases',
        'dynamic-imports',
        'reexports',
        'monorepo',
        'nextjs',
        'prisma',
        'broken-code',
      ])
    );
  });

  for (const fixtureName of fixtures) {
    it(`should verify fixture: ${fixtureName} against ground-truth with 100% integrity`, () => {
      const fixturePath = path.join(fixturesDir, fixtureName);
      const report = runVerification(fixturePath);

      // In broken-code, broken-syntax and missing-import shouldn't crash the scanner
      if (fixtureName === 'broken-code') {
        expect(report.detectedFilesCount).toBe(3);
        expect(report.brokenReferences.length).toBeGreaterThan(0); // correctly catches ghost import
        return;
      }

      expect(report.missingEdges).toEqual([]);
      expect(report.unexpectedEdges).toEqual([]);
      expect(report.isPassing).toBe(true);
    });
  }
});
