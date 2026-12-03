import { col, db } from '@/lib/db';
import { route, bad, getProduct, readProduct } from '@/lib/server';

export const GET = route(async ({ params }) => getProduct(Number(params.id)));

export const PUT = route(async ({ params, body }) => {
  const id = Number(params.id), ref = col('products').doc(String(id));
  if (!(await ref.get()).exists) throw bad('Produit introuvable', 404);
  await ref.update(await readProduct(body));
  return getProduct(id);
}, { admin: true });

// Produit déjà commandé : on le masque pour garder l'historique, sinon on le supprime
export const DELETE = route(async ({ params }) => {
  const id = Number(params.id), ref = col('products').doc(String(id));
  const used = !(await col('orders').where('productIds', 'array-contains', id).limit(1).get()).empty;
  if (used) await ref.update({ active: false });
  else {
    const batch = db().batch();
    (await col('reviews').where('productId', '==', id).get()).docs.forEach(d => batch.delete(d.ref));
    batch.delete(ref);
    await batch.commit();
  }
  return { ok: true };
}, { admin: true });
