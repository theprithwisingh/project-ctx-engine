export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER'
}

export type ID = string | number;

export interface BaseEntity<T = string> {
  id: T;
  createdAt: Date;
}

export interface UserDTO extends BaseEntity<string> {
  name: string;
  role: UserRole;
}
