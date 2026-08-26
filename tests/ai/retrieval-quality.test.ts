import { describe, it, expect } from 'vitest';
import path from 'path';
import { retrieveModuleContext } from '../../src/cli/commands/read.js';

describe('AI Context: Retrieval Quality, Precision & Recall', () => {
  const testProjectDir = path.resolve('test-project');

  it('should achieve high precision and recall when retrieving payment subsystem context', () => {
    const result = retrieveModuleContext('payment', testProjectDir);

    const expectedRelevant = [
      'src/payments/payment.controller.ts',
      'src/payments/payment.service.ts',
      'src/payments/stripe.ts',
      'src/jobs/payment-webhook.job.ts',
    ];

    const truePositives = expectedRelevant.filter(f => result.matchedFiles.includes(f));
    const recall = truePositives.length / expectedRelevant.length;

    expect(recall).toBe(1.0);
    expect(result.matchedFiles).toEqual(expect.arrayContaining(expectedRelevant));

    // Must not retrieve auth controller or auth repository
    expect(result.matchedFiles).not.toContain('src/auth/auth.repository.ts');
  });
});
