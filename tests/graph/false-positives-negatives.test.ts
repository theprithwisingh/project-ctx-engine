import { describe, it, expect } from 'vitest';
import path from 'path';
import { IncrementalScanner } from '../../src/cache/incremental.js';

describe('Graph Integrity: False Positives & False Negatives', () => {
  const nestedDir = path.resolve('tests/fixtures/nested');

  it('should not invent false-positive edges between similarly named files in different folders', () => {
    const scanner = new IncrementalScanner(nestedDir);
    const result = scanner.scan(true);
    const graph = result.graph;

    const authUser = graph.nodes.get('auth/user.ts');
    const adminUser = graph.nodes.get('admin/user.ts');
    const app = graph.nodes.get('app.ts');

    expect(authUser).toBeDefined();
    expect(adminUser).toBeDefined();
    expect(app).toBeDefined();

    // App imports auth/user.ts ONLY
    expect(app?.dependencies.has('auth/user.ts')).toBe(true);

    // App must NOT have false positive to admin/user.ts
    expect(app?.dependencies.has('admin/user.ts')).toBe(false);

    // auth/user and admin/user must not depend on each other
    expect(authUser?.dependencies.has('admin/user.ts')).toBe(false);
    expect(adminUser?.dependencies.has('auth/user.ts')).toBe(false);
  });
});
