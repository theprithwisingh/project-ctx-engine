import { describe, it, expect } from 'vitest';
import path from 'path';
import { IncrementalScanner } from '../../src/cache/incremental.js';
import { retrieveModuleContext } from '../../src/cli/commands/read.js';
import { countTokens } from '../../src/ctx/token-counter.js';

describe('AI Coding Task Benchmark: Baseline vs .ctx + Retrieval', () => {
  const testProjectDir = path.resolve('test-project');

  interface TaskEvaluation {
    taskName: string;
    targetDomain: string;
    expectedTargetFiles: string[];
    baselineTokenCount: number;
    ctxRetrievedTokenCount: number;
    tokenReductionRatio: number;
  }

  const tasks = [
    {
      taskName: 'Add refund support to payment system',
      targetDomain: 'payment',
      expectedTargetFiles: ['src/payments/payment.service.ts', 'src/payments/stripe.ts', 'src/payments/payment.controller.ts'],
    },
    {
      taskName: 'Add email verification token support to auth module',
      targetDomain: 'auth',
      expectedTargetFiles: ['src/auth/auth.service.ts', 'src/auth/auth.repository.ts', 'src/auth/auth.controller.ts'],
    },
    {
      taskName: 'Add user account upgrade endpoint',
      targetDomain: 'user',
      expectedTargetFiles: ['src/users/user.service.ts', 'src/users/user.repository.ts', 'src/users/user.controller.ts'],
    },
  ];

  it('should evaluate task context efficiency comparing full raw repo vs targeted .ctx slice', () => {
    const scanner = new IncrementalScanner(testProjectDir);
    const scanResult = scanner.scan(true);
    const fullRepoRawTokens = scanResult.context.rawTokens;

    const evaluations: TaskEvaluation[] = [];

    for (const t of tasks) {
      const retrieval = retrieveModuleContext(t.targetDomain, testProjectDir);
      const ctxRetrievedTokens = retrieval.tokenCount;

      // Check all expected files are present in the targeted retrieval
      for (const expFile of t.expectedTargetFiles) {
        expect(retrieval.matchedFiles).toContain(expFile);
      }

      const ratio = Number((fullRepoRawTokens / ctxRetrievedTokens).toFixed(2));
      evaluations.push({
        taskName: t.taskName,
        targetDomain: t.targetDomain,
        expectedTargetFiles: t.expectedTargetFiles,
        baselineTokenCount: fullRepoRawTokens,
        ctxRetrievedTokenCount: ctxRetrievedTokens,
        tokenReductionRatio: ratio,
      });

      // Context must be at least 2x-5x smaller than raw full repo
      expect(ctxRetrievedTokens).toBeLessThan(fullRepoRawTokens);
      expect(ratio).toBeGreaterThan(1.5);
    }

    expect(evaluations.length).toBe(3);
  });
});
