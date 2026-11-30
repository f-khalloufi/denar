import { sql } from '@/lib/db';
import { route, bad, productRows, productOut, readProduct } from '@/lib/server';

export const GET = route(async ({ params }) => {
  const [p] = await productRows(Number(params.id));
  if (!p) throw bad('Produit introuvable', 404);
  return productOut(p);
});

export const PUT = route(async ({ params, body }) => {
  const p = await readProduct(body);
  const r = await sql`update products set name = ${p.name}, description = ${p.description}, price = ${p.price},
    stock = ${p.stock}, images = ${JSON.stringify(p.images)}::jsonb, colors = ${JSON.stringify(p.colors)}::jsonb,
    nicotine = ${JSON.stringify(p.nicotine)}::jsonb, specs = ${p.specs}, category_id = ${p.categoryId}
    where id = ${Number(params.id)} returning id`;
  if (!r.length) throw bad('Produit introuvable', 404);
  return productOut((await productRows(r[0].id))[0]);
}, { admin: true });

// Produit déjà commandé : on le masque pour garder l'historique, sinon on le supprime
export const DELETE = route(async ({ params }) => {
  const id = Number(params.id);
  const [{ n }] = await sql`select count(*)::int as n from order_items where product_id = ${id}`;
  if (n) await sql`update products set active = false where id = ${id}`;
  else await sql`delete from products where id = ${id}`;
  return { ok: true };
}, { admin: true });
