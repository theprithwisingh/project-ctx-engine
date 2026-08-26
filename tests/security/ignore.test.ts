import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import path from 'path';
import fs from 'fs';
import { IncrementalScanner, getAllSourceFiles } from '../../src/cache/incremental.js';

describe('Security & Ignore Rules: Sensitive File Protection', () => {
  const secretScratchDir = path.resolve('scratch-security-test');

  beforeEach(() => {
    if (fs.existsSync(secretScratchDir)) {
      fs.rmSync(secretScratchDir, { recursive: true, force: true });
    }
    fs.mkdirSync(secretScratchDir, { recursive: true });

    // Valid code
    fs.writeFileSync(path.join(secretScratchDir, 'index.ts'), 'export const app = "healthy";');

    // Sensitive files
    fs.writeFileSync(path.join(secretScratchDir, '.env'), 'DATABASE_PASSWORD=supersecret');
    fs.writeFileSync(path.join(secretScratchDir, '.env.production'), 'STRIPE_SECRET=sk_live_123');
    fs.writeFileSync(path.join(secretScratchDir, 'credentials.json'), '{"apiKey": "abc"}');
    fs.writeFileSync(path.join(secretScratchDir, 'private.key'), '-----BEGIN PRIVATE KEY-----');
    fs.writeFileSync(path.join(secretScratchDir, 'secrets.txt'), 'password123');

    // Custom .ctxignore
    fs.writeFileSync(path.join(secretScratchDir, '.ctxignore'), 'ignored-folder/\n*.draft.ts');
    fs.mkdirSync(path.join(secretScratchDir, 'ignored-folder'), { recursive: true });
    fs.writeFileSync(path.join(secretScratchDir, 'ignored-folder', 'internal.ts'), 'export const x = 1;');
    fs.writeFileSync(path.join(secretScratchDir, 'temp.draft.ts'), 'export const draft = 1;');
  });

  afterEach(() => {
    if (fs.existsSync(secretScratchDir)) {
      fs.rmSync(secretScratchDir, { recursive: true, force: true });
    }
  });

  it('should NEVER index sensitive files or expose secrets in .ctx context', () => {
    const files = getAllSourceFiles(secretScratchDir);

    expect(files).toContain('index.ts');
    expect(files).not.toContain('.env');
    expect(files).not.toContain('.env.production');
    expect(files).not.toContain('credentials.json');
    expect(files).not.toContain('private.key');
    expect(files).not.toContain('secrets.txt');
    expect(files).not.toContain('ignored-folder/internal.ts');

    const scanner = new IncrementalScanner(secretScratchDir);
    const result = scanner.scan(true);
    const ctx = result.context.content;

    expect(ctx).not.toContain('supersecret');
    expect(ctx).not.toContain('sk_live_123');
    expect(ctx).not.toContain('password123');
  });
});
