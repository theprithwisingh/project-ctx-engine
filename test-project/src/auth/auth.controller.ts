import { AuthService, AuthCredentials } from './auth.service';

export class AuthController {
  constructor(private authService: AuthService = new AuthService()) {}

  /**
   * POST /api/auth/register
   */
  async register(req: { body: AuthCredentials }, res: { status: (code: number) => any; json: (data: any) => void }) {
    try {
      const result = await this.authService.register(req.body);
      return res.status(201).json(result);
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  }

  /**
   * POST /api/auth/login
   */
  async login(req: { body: AuthCredentials }, res: { status: (code: number) => any; json: (data: any) => void }) {
    try {
      const result = await this.authService.login(req.body);
      return res.status(200).json(result);
    } catch (err: any) {
      return res.status(401).json({ error: err.message });
    }
  }

  /**
   * POST /api/auth/logout
   */
  async logout(req: { headers: { authorization?: string } }, res: { status: (code: number) => any; json: (data: any) => void }) {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (token) {
        await this.authService.logout(token);
      }
      return res.status(200).json({ success: true });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }
}
