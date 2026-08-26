import { describe, it, expect } from 'vitest';
import path from 'path';
import { runVerification } from '../../src/cli/commands/verify.js';
import { retrieveModuleContext } from '../../src/cli/commands/read.js';
import { explainFile } from '../../src/cli/commands/explain.js';

describe('CLI Commands: verify, read, and explain', () => {
  const testProjectDir = path.resolve('test-project');

  it('should run verification on test-project and pass with 0 errors', () => {
    const report = runVerification(testProjectDir);
    expect(report.detectedFilesCount).toBeGreaterThanOrEqual(11);
    expect(report.missingEdges).toEqual([]);
    expect(report.brokenReferences).toEqual([]);
    expect(report.isPassing).toBe(true);
  });

  it('should retrieve targeted module slice using readCommand helper', () => {
    const result = retrieveModuleContext('payments', testProjectDir);
    expect(result.matchedFiles.length).toBeGreaterThanOrEqual(3);
    expect(result.contextSnippet).toContain('PaymentService');
    expect(result.tokenCount).toBeGreaterThan(50);
  });

  it('should explain semantic details of a file with upstream and downstream links', () => {
    const explanation = explainFile('src/auth/auth.service.ts', testProjectDir);
    expect(explanation).toContain('SERVICE');
    expect(explanation).toContain('AuthService');
    expect(explanation).toContain('src/auth/auth.repository.ts');
    expect(explanation).toContain('src/auth/auth.controller.ts');
  });

  it('should throw error when explaining a non-existent file', () => {
    expect(() => explainFile('src/ghost/ghost.ts', testProjectDir)).toThrow();
  });
});
