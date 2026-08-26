import { describe, it, expect } from 'vitest';
import { parseTypeScriptFile } from '../../src/parser/ts-parser.js';

describe('Parser Correctness: Exports', () => {
  it('should detect class, interface, function and variable exports', () => {
    const code = `
      export interface AuthCredentials {
        email: string;
        password: string;
      }

      export class AuthService {
        async login() {}
      }

      export function validateSession(token: string): boolean {
        return true;
      }

      export const JWT_EXPIRY = 3600;
    `;

    const parsed = parseTypeScriptFile(code, 'src/auth/auth.service.ts');

    expect(parsed.exports.length).toBe(4);
    expect(parsed.exports.map(e => e.name)).toEqual(
      expect.arrayContaining(['AuthCredentials', 'AuthService', 'validateSession', 'JWT_EXPIRY'])
    );
  });
});
