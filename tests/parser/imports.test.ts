import { describe, it, expect } from 'vitest';
import { parseTypeScriptFile } from '../../src/parser/ts-parser.js';

describe('Parser Correctness: Imports', () => {
  it('should parse named imports and default imports correctly', () => {
    const code = `
      import bcrypt from 'bcrypt';
      import { AuthRepository } from './auth.repository';
      import { UserService, UserProfile } from '../users/user.service';
    `;

    const parsed = parseTypeScriptFile(code, 'src/auth/auth.service.ts');

    expect(parsed.imports.length).toBe(3);

    const bcryptImport = parsed.imports.find(i => i.source === 'bcrypt');
    expect(bcryptImport).toBeDefined();
    expect(bcryptImport?.specifiers[0].isDefault).toBe(true);

    const authRepoImport = parsed.imports.find(i => i.source === './auth.repository');
    expect(authRepoImport).toBeDefined();
    expect(authRepoImport?.resolvedPath).toBe('src/auth/auth.repository.ts');
    expect(authRepoImport?.specifiers[0].importedName).toBe('AuthRepository');

    const userImport = parsed.imports.find(i => i.source === '../users/user.service');
    expect(userImport).toBeDefined();
    expect(userImport?.resolvedPath).toBe('src/users/user.service.ts');
    expect(userImport?.specifiers.length).toBe(2);
  });
});
