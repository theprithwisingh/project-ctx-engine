import { UserRepository, CreateUserData } from './user.repository';

export class UserService {
  constructor(private userRepository: UserRepository = new UserRepository()) {}

  async createUser(data: CreateUserData) {
    return this.userRepository.create(data);
  }

  async getUserById(id: string) {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  async getUserByEmail(email: string) {
    return this.userRepository.findByEmail(email);
  }

  async upgradeUserTier(userId: string, tier: 'pro' | 'enterprise') {
    return this.userRepository.updateTier(userId, tier);
  }

  async deleteAccount(userId: string) {
    return this.userRepository.deleteUser(userId);
  }
}
