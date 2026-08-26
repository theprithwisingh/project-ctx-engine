import { describe, it, expect } from 'vitest';
import path from 'path';
import { IncrementalScanner } from '../../src/cache/incremental.js';

describe('.ctx Correctness: Serialization & Semantic Completeness', () => {
  const testProjectDir = path.resolve('test-project');

  it('should serialize comprehensive architectural context without missing any critical symbol', () => {
    const scanner = new IncrementalScanner(testProjectDir);
    const result = scanner.scan(true);
    const ctx = result.context.content;

    // Check layer definitions
    expect(ctx).toContain('Architectural Layers');
    expect(ctx).toContain('CONTROLLERS');
    expect(ctx).toContain('SERVICES');
    expect(ctx).toContain('REPOSITORIES');

    // Check API routes
    expect(ctx).toContain('/api/auth/register');
    expect(ctx).toContain('/api/auth/login');
    expect(ctx).toContain('/api/payments/checkout');

    // Check Schema models
    expect(ctx).toContain('Model: `User`');
    expect(ctx).toContain('Model: `Payment`');
    expect(ctx).toContain('Model: `AuthToken`');

    // Check signatures
    expect(ctx).toContain('class AuthService');
    expect(ctx).toContain('class UserService');
    expect(ctx).toContain('class PaymentService');
    expect(ctx).toContain('class StripeClient');
    expect(ctx).toContain('class PaymentWebhookJob');
  });
});
