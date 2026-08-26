import { describe, it, expect } from 'vitest';
import { parseTypeScriptFile } from '../../src/parser/ts-parser.js';

describe('Advanced Parser: Re-exports, Dynamic Imports, and Types', () => {
  it('should parse re-export statements and create import dependencies', () => {
    const code = `
      export * from './sub-module-a';
      export { HelperService } from './sub-module-b';
    `;
    const parsed = parseTypeScriptFile(code, 'src/index.ts');

    expect(parsed.imports.length).toBe(2);
    expect(parsed.imports[0].resolvedPath).toBe('src/sub-module-a.ts');
    expect(parsed.imports[1].resolvedPath).toBe('src/sub-module-b.ts');
    expect(parsed.exports.some(e => e.name === 'HelperService')).toBe(true);
  });

  it('should parse dynamic import expressions', () => {
    const code = `
      export async function loadPlugin() {
        const mod = await import('./plugin-module');
        return mod;
      }
    `;
    const parsed = parseTypeScriptFile(code, 'src/loader.ts');

    expect(parsed.imports.length).toBe(1);
    expect(parsed.imports[0].resolvedPath).toBe('src/plugin-module.ts');
  });

  it('should parse class inheritance and interface implementation', () => {
    const code = `
      export interface IRepository {
        find(id: string): any;
      }

      export class BaseRepo {}

      export class UserRepo extends BaseRepo implements IRepository {
        find(id: string) { return { id }; }
      }
    `;
    const parsed = parseTypeScriptFile(code, 'src/user.repo.ts');

    expect(parsed.classes.length).toBe(2);
    const userRepo = parsed.classes.find(c => c.name === 'UserRepo');
    expect(userRepo).toBeDefined();
    expect(userRepo?.methods.some(m => m.name === 'find')).toBe(true);
  });
});
