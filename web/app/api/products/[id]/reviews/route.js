import { col, db, getUser, reserveId, row, now, FieldValue } from '@/lib/db';
import { route, bad } from '@/lib/server';

export const GET = route(async ({ params }) => {
  const rows = (await col('reviews').where('productId', '==', Number(params.id)).get()).docs
    .map(row).sort((a, b) => b.id - a.id);
  const avg = rows.length ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0;
  return {
    average: Math.round(avg * 10) / 10, count: rows.length,
    reviews: rows.map(r => ({ id: r.id, name: r.name, rating: r.rating, text: r.text, date: r.createdAt })),
  };
});

export const POST = route(async ({ user, params, body }) => {
  let name = String(body.name || '').trim();
  if (user) { const u = await getUser(user.id); if (u) name = u.name; }
  const text = String(body.text || '').trim().slice(0, 500), rating = parseInt(body.rating);
  if (!name || !text || !(rating >= 1 && rating <= 5)) throw bad('Nom, note (1 à 5) et avis requis');
  const pid = Number(params.id), pref = col('products').doc(String(pid));
  await db().runTransaction(async tx => {
    if (!(await tx.get(pref)).exists) throw bad('Produit introuvable', 404);
    const id = await reserveId(tx, 'reviews');
    tx.set(col('reviews').doc(String(id)), { productId: pid, userId: user?.id ?? null, name: name.slice(0, 40), rating, text, createdAt: now() });
    tx.update(pref, { ratingSum: FieldValue.increment(rating), reviewCount: FieldValue.increment(1) });
  });
  return { ok: true };
});
