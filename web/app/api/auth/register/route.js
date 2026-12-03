import bcrypt from 'bcryptjs';
import { createUser } from '@/lib/db';
import { route, bad, sign, userOut } from '@/lib/server';

export const POST = route(async ({ body }) => {
  const { name, email, password, phone } = body;
  if (!String(name || '').trim() || !/^\S+@\S+\.\S+$/.test(email || '') || (password || '').length < 6)
    throw bad('Nom, email valide et mot de passe (6 caractères minimum) requis');
  const u = await createUser({ name: name.trim(), email, phone: phone || null, password: await bcrypt.hash(password, 10) });
  return { token: await sign(u), user: userOut(u) };
});
