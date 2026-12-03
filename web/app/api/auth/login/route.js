import bcrypt from 'bcryptjs';
import { userByEmail } from '@/lib/db';
import { route, bad, sign, userOut } from '@/lib/server';

export const POST = route(async ({ body }) => {
  const u = await userByEmail(String(body.email || ''));
  if (!u || !(await bcrypt.compare(String(body.password || ''), u.password))) throw bad('Email ou mot de passe incorrect', 401);
  return { token: await sign(u), user: userOut(u) };
});
