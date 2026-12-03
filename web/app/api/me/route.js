import bcrypt from 'bcryptjs';
import { col, getUser } from '@/lib/db';
import { route, bad, userOut } from '@/lib/server';

export const GET = route(async ({ user }) => {
  const u = await getUser(user.id);
  if (!u) throw bad('Compte introuvable', 401);
  return userOut(u);
}, { auth: true });

export const PUT = route(async ({ user, body }) => {
  const old = await getUser(user.id);
  if (!old) throw bad('Compte introuvable', 401);
  const patch = {
    name: String(body.name || old.name).trim(),
    phone: body.phone ?? old.phone,
    address: body.address ?? old.address,
  };
  if (body.newPassword) {
    if (String(body.newPassword).length < 6) throw bad('Mot de passe : 6 caractères minimum');
    patch.password = await bcrypt.hash(String(body.newPassword), 10);
  }
  await col('users').doc(String(user.id)).update(patch);
  return userOut({ ...old, ...patch });
}, { auth: true });
