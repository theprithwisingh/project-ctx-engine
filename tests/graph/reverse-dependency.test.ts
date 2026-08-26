import { describe, it, expect } from 'vitest';
import path from 'path';
import { IncrementalScanner } from '../../src/cache/incremental.js';

describe('Graph Correctness: Reverse Dependencies (Dependents)', () => {
  const testProjectDir = path.resolve('test-project');

  it('should accurately index reverse dependencies (dependents)', () => {
    const scanner = new IncrementalScanner(testProjectDir);
    const result = scanner.scan(true);
    const graph = result.graph;

    const userRepo = graph.nodes.get('src/users/user.repository.ts');
    expect(userRepo).toBeDefined();
    expect(userRepo?.dependents.has('src/users/user.service.ts')).toBe(true);

    const userService = graph.nodes.get('src/users/user.service.ts');
    expect(userService).toBeDefined();
    expect(userService?.dependents.has('src/users/user.controller.ts')).toBe(true);
    expect(userService?.dependents.has('src/auth/auth.service.ts')).toBe(true);
    expect(userService?.dependents.has('src/payments/payment.service.ts')).toBe(true);
  });
});
