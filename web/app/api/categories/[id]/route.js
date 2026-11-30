import { sql } from '@/lib/db';
import { route, bad } from '@/lib/server';

export const DELETE = route(async ({ params }) => {
  const id = Number(params.id);
  const [{ n }] = await sql`select count(*)::int as n from products where category_id = ${id} and active`;
  if (n) throw bad('Catégorie non vide');
  await sql`update products set category_id = null where category_id = ${id}`;
  await sql`delete from categories where id = ${id}`;
  return { ok: true };
}, { admin: true });
