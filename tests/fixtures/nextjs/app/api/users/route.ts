import { db } from '../../../lib/db';

/**
 * GET /api/users
 */
export async function GET(request: Request) {
  const users = db.query('SELECT * FROM users');
  return Response.json({ users });
}
