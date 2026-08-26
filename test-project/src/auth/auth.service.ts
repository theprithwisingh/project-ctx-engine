import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AuthRepository } from './auth.repository';
import { UserService } from '../users/user.service';

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface AuthResult {
  token: string;
  user: {
    id: string;
    email: string;
    name?: string | null;
  };
}

export class AuthService {
  constructor(
    private authRepository: AuthRepository = new AuthRepository(),
    private userService: UserService = new UserService()
  ) {}

  async register(credentials: AuthCredentials): Promise<AuthResult> {
    const existing = await this.userService.getUserByEmail(credentials.email);
    if (existing) {
      throw new Error('User already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(credentials.password, salt);

    const user = await this.userService.createUser({
      email: credentials.email,
      passwordHash,
    });

    const token = this.generateJwtToken(user.id);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await this.authRepository.saveToken(user.id, token, expiresAt);

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    };
  }

  async login(credentials: AuthCredentials): Promise<AuthResult> {
    const user = await this.userService.getUserByEmail(credentials.email);
    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(credentials.password, user.passwordHash);
    if (!isMatch) {
      throw new Error('Invalid credentials');
    }

    const token = this.generateJwtToken(user.id);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await this.authRepository.saveToken(user.id, token, expiresAt);

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    };
  }

  async validateToken(token: string) {
    const tokenRecord = await this.authRepository.findToken(token);
    if (!tokenRecord || tokenRecord.expiresAt < new Date()) {
      return null;
    }
    return tokenRecord.user;
  }

  async logout(token: string): Promise<void> {
    await this.authRepository.deleteToken(token);
  }

  private generateJwtToken(userId: string): string {
    return jwt.sign({ userId }, process.env.JWT_SECRET || 'secret-key', {
      expiresIn: '24h',
    });
  }
}
