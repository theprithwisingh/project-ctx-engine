import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import path from 'path';
import fs from 'fs';
import { IncrementalScanner } from '../../src/cache/incremental.js';

describe('Incremental Updates & Cache Invalidation: Stale Node Prevention', () => {
  const scratchDir = path.resolve('scratch-test-project');

  beforeEach(() => {
    if (fs.existsSync(scratchDir)) {
      fs.rmSync(scratchDir, { recursive: true, force: true });
    }
    fs.mkdirSync(path.join(scratchDir, 'src'), { recursive: true });

    // File A
    fs.writeFileSync(
      path.join(scratchDir, 'src', 'a.ts'),
      `export class ServiceA { run() { return 'a'; } }`
    );

    // File B imports A
    fs.writeFileSync(
      path.join(scratchDir, 'src', 'b.ts'),
      `import { ServiceA } from './a';\nexport class ServiceB { constructor(private a: ServiceA = new ServiceA()) {} }`
    );
  });

  afterEach(() => {
    if (fs.existsSync(scratchDir)) {
      fs.rmSync(scratchDir, { recursive: true, force: true });
    }
  });

  it('should incrementally update when a file changes without rebuilding entire graph', () => {
    const scanner = new IncrementalScanner(scratchDir);

    // 1. Initial Scan
    const initial = scanner.scan(true);
    expect(initial.scannedFilesCount).toBe(2);
    expect(initial.graph.nodes.size).toBe(2);
    expect(initial.graph.edges.length).toBe(1);

    // 2. Modify File A
    fs.appendFileSync(path.join(scratchDir, 'src', 'a.ts'), '\nexport class ServiceA2 {}');

    const update1 = scanner.scan(false);
    expect(update1.modifiedCount).toBe(1);
    expect(update1.unchangedCount).toBe(1);

    // 3. Rename File A -> File C and delete File A (e.g. Git branch switch / refactoring)
    fs.unlinkSync(path.join(scratchDir, 'src', 'a.ts'));
    fs.writeFileSync(
      path.join(scratchDir, 'src', 'c.ts'),
      `export class ServiceC { run() { return 'c'; } }`
    );
    // Update B to import C
    fs.writeFileSync(
      path.join(scratchDir, 'src', 'b.ts'),
      `import { ServiceC } from './c';\nexport class ServiceB { constructor(private c: ServiceC = new ServiceC()) {} }`
    );

    const update2 = scanner.scan(false);

    // Verify stale node 'src/a.ts' is completely purged
    expect(update2.deletedCount).toBe(1);
    expect(update2.graph.nodes.has('src/a.ts')).toBe(false);
    expect(update2.graph.nodes.has('src/c.ts')).toBe(true);
    expect(update2.graph.nodes.has('src/b.ts')).toBe(true);

    // Edge must point b -> c, not b -> a
    expect(update2.graph.edges.some(e => e.from === 'src/b.ts' && e.to === 'src/c.ts')).toBe(true);
    expect(update2.graph.edges.some(e => e.to === 'src/a.ts')).toBe(false);
  });
});
