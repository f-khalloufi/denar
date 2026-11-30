import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';
import { route, bad, sign, userOut } from '@/lib/server';

export const POST = route(async ({ body }) => {
  const { name, email, password, phone } = body;
  if (!String(name || '').trim() || !/^\S+@\S+\.\S+$/.test(email || '') || (password || '').length < 6)
    throw bad('Nom, email valide et mot de passe (6 caractères minimum) requis');
  const [u] = await sql`insert into users (name, email, phone, password)
    values (${name.trim()}, ${email.trim().toLowerCase()}, ${phone || null}, ${await bcrypt.hash(password, 10)}) returning *`;
  return { token: await sign(u), user: userOut(u) };
});
