import { UserDTO, UserRole } from './types';

export function createUser(name: string): UserDTO {
  return {
    id: 'u1',
    name,
    role: UserRole.USER,
    createdAt: new Date(),
  };
}
