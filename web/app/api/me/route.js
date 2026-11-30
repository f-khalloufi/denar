import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';
import { route, bad, userOut } from '@/lib/server';

export const GET = route(async ({ user }) => {
  const [u] = await sql`select * from users where id = ${user.id}`;
  if (!u) throw bad('Compte introuvable', 401);
  return userOut(u);
}, { auth: true });

export const PUT = route(async ({ user, body }) => {
  const [old] = await sql`select * from users where id = ${user.id}`;
  if (!old) throw bad('Compte introuvable', 401);
  let password = old.password;
  if (body.newPassword) {
    if (String(body.newPassword).length < 6) throw bad('Mot de passe : 6 caractères minimum');
    password = await bcrypt.hash(String(body.newPassword), 10);
  }
  const name = String(body.name || old.name).trim();
  const phone = body.phone ?? old.phone, address = body.address ?? old.address;
  const [u] = await sql`update users set name = ${name}, phone = ${phone}, address = ${address}, password = ${password}
    where id = ${user.id} returning *`;
  return userOut(u);
}, { auth: true });
