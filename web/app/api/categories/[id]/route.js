import { col, db } from '@/lib/db';
import { route, bad } from '@/lib/server';

export const DELETE = route(async ({ params }) => {
  const id = Number(params.id);
  const products = (await col('products').where('categoryId', '==', id).get()).docs;
  if (products.some(d => d.data().active)) throw bad('Catégorie non vide');
  const batch = db().batch();
  products.forEach(d => batch.update(d.ref, { categoryId: null }));
  batch.delete(col('categories').doc(String(id)));
  await batch.commit();
  return { ok: true };
}, { admin: true });
