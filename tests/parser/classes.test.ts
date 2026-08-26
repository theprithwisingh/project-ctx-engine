import { describe, it, expect } from 'vitest';
import { parseTypeScriptFile } from '../../src/parser/ts-parser.js';

describe('Parser Correctness: Classes & Methods', () => {
  it('should parse constructor parameters, types, and methods', () => {
    const code = `
      export class UserService {
        constructor(private userRepository: UserRepository = new UserRepository()) {}

        async getUserById(id: string): Promise<User> {
          return this.userRepository.findById(id);
        }
      }
    `;

    const parsed = parseTypeScriptFile(code, 'src/users/user.service.ts');

    expect(parsed.classes.length).toBe(1);
    const cls = parsed.classes[0];
    expect(cls.name).toBe('UserService');
    expect(cls.constructorParams?.length).toBe(1);
    expect(cls.constructorParams?.[0].name).toBe('userRepository');

    expect(cls.methods.length).toBe(1);
    const m = cls.methods[0];
    expect(m.name).toBe('getUserById');
    expect(m.isAsync).toBe(true);
    expect(m.params[0].name).toBe('id');
    expect(m.calls).toContain('findById');
  });
});
