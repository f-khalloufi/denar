import { sql } from '@/lib/db';
import { route, bad } from '@/lib/server';

// Public : modes actifs. Admin : /api/payment-methods?all=1 pour tout voir
export const GET = route(async ({ req, user }) => {
  const all = new URL(req.url).searchParams.get('all');
  if (all) {
    if (user?.role !== 'ADMIN') throw bad('Accès refusé', 403);
    return sql`select code, label, info, enabled from payment_methods order by code`;
  }
  return sql`select code, label, info from payment_methods where enabled order by code`;
});

export const PUT = route(async ({ body }) => {
  const [m] = await sql`update payment_methods set enabled = ${!!body.enabled}, info = ${String(body.info || '')}
    where code = ${String(body.code)} returning code`;
  if (!m) throw bad('Mode introuvable', 404);
  return { ok: true };
}, { admin: true });
