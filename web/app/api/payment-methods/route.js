import { col } from '@/lib/db';
import { route, bad } from '@/lib/server';

// Public : modes actifs. Admin : /api/payment-methods?all=1 pour tout voir
export const GET = route(async ({ req, user }) => {
  const all = new URL(req.url).searchParams.get('all');
  const list = (await col('payment_methods').get()).docs.map(d => d.data()).sort((a, b) => a.code.localeCompare(b.code));
  if (all) {
    if (user?.role !== 'ADMIN') throw bad('Accès refusé', 403);
    return list;
  }
  return list.filter(m => m.enabled).map(({ code, label, info }) => ({ code, label, info }));
});

export const PUT = route(async ({ body }) => {
  const ref = col('payment_methods').doc(String(body.code));
  if (!(await ref.get()).exists) throw bad('Mode introuvable', 404);
  await ref.update({ enabled: !!body.enabled, info: String(body.info || '') });
  return { ok: true };
}, { admin: true });
