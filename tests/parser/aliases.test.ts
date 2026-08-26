import { describe, it, expect } from 'vitest';
import path from 'path';
import { IncrementalScanner } from '../../src/cache/incremental.js';

describe('Module Resolution: tsconfig.json Path Aliases', () => {
  const aliasesDir = path.resolve('tests/fixtures/aliases');

  it('should resolve @/services/auth.service path alias to actual source file', () => {
    const scanner = new IncrementalScanner(aliasesDir);
    const result = scanner.scan(true);
    const graph = result.graph;

    expect(graph.nodes.has('src/controllers/auth.controller.ts')).toBe(true);
    expect(graph.nodes.has('src/services/auth.service.ts')).toBe(true);

    const controllerNode = graph.nodes.get('src/controllers/auth.controller.ts');
    expect(controllerNode).toBeDefined();
    expect(controllerNode?.dependencies.has('src/services/auth.service.ts')).toBe(true);

    const serviceNode = graph.nodes.get('src/services/auth.service.ts');
    expect(serviceNode).toBeDefined();
    expect(serviceNode?.dependents.has('src/controllers/auth.controller.ts')).toBe(true);
  });
});
