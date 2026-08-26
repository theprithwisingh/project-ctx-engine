import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import path from 'path';
import fs from 'fs';
import { IncrementalScanner } from '../../src/cache/incremental.js';

describe('Git Integrity: Branch Switches, Directory Moves & Stale Node Purging', () => {
  const gitScratchDir = path.resolve('scratch-git-test');

  beforeEach(() => {
    if (fs.existsSync(gitScratchDir)) {
      fs.rmSync(gitScratchDir, { recursive: true, force: true });
    }
    fs.mkdirSync(path.join(gitScratchDir, 'src'), { recursive: true });

    // Branch A state
    fs.writeFileSync(
      path.join(gitScratchDir, 'src', 'featureA.ts'),
      'export class FeatureA { compute() { return 100; } }'
    );
    fs.writeFileSync(
      path.join(gitScratchDir, 'src', 'main.ts'),
      "import { FeatureA } from './featureA';\nexport class Main { a = new FeatureA(); }"
    );
  });

  afterEach(() => {
    if (fs.existsSync(gitScratchDir)) {
      fs.rmSync(gitScratchDir, { recursive: true, force: true });
    }
  });

  it('should clean up stale nodes when switching branch or moving directories', () => {
    const scanner = new IncrementalScanner(gitScratchDir);

    // Initial scan on Branch A
    const branchAResult = scanner.scan(false);
    expect(branchAResult.graph.nodes.has('src/featureA.ts')).toBe(true);
    expect(branchAResult.graph.nodes.has('src/main.ts')).toBe(true);
    expect(branchAResult.graph.edges.length).toBe(1);

    // Simulate "git checkout branch-b" (featureA is deleted, featureB in subfolder is added, main is updated)
    fs.unlinkSync(path.join(gitScratchDir, 'src', 'featureA.ts'));
    fs.mkdirSync(path.join(gitScratchDir, 'src', 'features'), { recursive: true });
    fs.writeFileSync(
      path.join(gitScratchDir, 'src', 'features', 'featureB.ts'),
      'export class FeatureB { compute() { return 200; } }'
    );
    fs.writeFileSync(
      path.join(gitScratchDir, 'src', 'main.ts'),
      "import { FeatureB } from './features/featureB';\nexport class Main { b = new FeatureB(); }"
    );

    // Incremental scan on Branch B
    const branchBResult = scanner.scan(false);

    // featureA must be PURGED
    expect(branchBResult.graph.nodes.has('src/featureA.ts')).toBe(false);
    expect(branchBResult.graph.nodes.has('src/features/featureB.ts')).toBe(true);
    expect(branchBResult.graph.nodes.has('src/main.ts')).toBe(true);

    // Edges must point main -> featureB, NOT main -> featureA
    expect(branchBResult.graph.edges.some(e => e.to === 'src/featureA.ts')).toBe(false);
    expect(branchBResult.graph.edges.some(e => e.from === 'src/main.ts' && e.to === 'src/features/featureB.ts')).toBe(true);
  });
});
