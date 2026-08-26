import { PrismaClient, AuthToken, User } from '@prisma/client';

export class AuthRepository {
  private prisma: PrismaClient;

  constructor(prismaClient?: PrismaClient) {
    this.prisma = prismaClient || new PrismaClient();
  }

  async saveToken(userId: string, token: string, expiresAt: Date): Promise<AuthToken> {
    return this.prisma.authToken.create({
      data: {
        userId,
        token,
        expiresAt,
      },
    });
  }

  async findToken(token: string): Promise<(AuthToken & { user: User }) | null> {
    return this.prisma.authToken.findUnique({
      where: { token },
      include: { user: true },
    });
  }

  async deleteToken(token: string): Promise<void> {
    await this.prisma.authToken.delete({
      where: { token },
    });
  }

  async deleteExpiredTokens(): Promise<number> {
    const result = await this.prisma.authToken.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });
    return result.count;
  }
}
