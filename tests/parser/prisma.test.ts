import { describe, it, expect } from 'vitest';
import { parsePrismaSchema } from '../../src/parser/prisma-parser.js';

describe('Parser Correctness: Prisma Schema', () => {
  it('should parse models, relations, ids, and unique fields', () => {
    const schema = `
      model User {
        id           String        @id @default(uuid())
        email        String        @unique
        payments     Payment[]
      }

      model Payment {
        id       String @id @default(uuid())
        userId   String
        user     User   @relation(fields: [userId], references: [id])
      }
    `;

    const parsed = parsePrismaSchema(schema, 'prisma/schema.prisma');

    expect(parsed.models.length).toBe(2);
    const userModel = parsed.models.find(m => m.name === 'User');
    expect(userModel).toBeDefined();
    expect(userModel?.fields.find(f => f.name === 'id')?.isId).toBe(true);
    expect(userModel?.fields.find(f => f.name === 'email')?.isUnique).toBe(true);

    const paymentModel = parsed.models.find(m => m.name === 'Payment');
    expect(paymentModel).toBeDefined();
    expect(paymentModel?.fields.find(f => f.name === 'user')?.relationModel).toBe('User');
  });
});
