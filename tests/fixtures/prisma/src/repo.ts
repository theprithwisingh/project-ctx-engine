import { PrismaClient } from '@prisma/client';

export class CustomerRepository {
  private prisma = new PrismaClient();

  async findCustomer(id: string) {
    return this.prisma.customer.findUnique({ where: { id } });
  }
}
