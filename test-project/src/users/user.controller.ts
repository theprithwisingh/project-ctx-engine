import { UserService } from './user.service';

export class UserController {
  constructor(private userService: UserService = new UserService()) {}

  /**
   * GET /api/users/:id
   */
  async getProfile(req: { params: { id: string } }, res: { status: (code: number) => any; json: (data: any) => void }) {
    try {
      const user = await this.userService.getUserById(req.params.id);
      return res.status(200).json({ user });
    } catch (err: any) {
      return res.status(404).json({ error: err.message });
    }
  }

  /**
   * DELETE /api/users/:id
   */
  async deleteAccount(req: { params: { id: string } }, res: { status: (code: number) => any; json: (data: any) => void }) {
    try {
      await this.userService.deleteAccount(req.params.id);
      return res.status(200).json({ success: true });
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  }
}
