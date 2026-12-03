import { col, db, FieldValue } from '@/lib/db';
import { route, bad } from '@/lib/server';

export const DELETE = route(async ({ params }) => {
  const rref = col('reviews').doc(String(Number(params.id)));
  await db().runTransaction(async tx => {
    const r = await tx.get(rref);
    if (!r.exists) throw bad('Avis introuvable', 404);
    const pref = col('products').doc(String(r.data().productId)), p = await tx.get(pref);
    tx.delete(rref);
    if (p.exists) tx.update(pref, { ratingSum: FieldValue.increment(-r.data().rating), reviewCount: FieldValue.increment(-1) });
  });
  return { ok: true };
}, { admin: true });
