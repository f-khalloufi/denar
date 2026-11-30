import { sql } from '@/lib/db';
import { route, bad } from '@/lib/server';

export const GET = route(async ({ params }) => {
  const rows = await sql`select id, name, rating, text, created_at from reviews where product_id = ${Number(params.id)} order by id desc`;
  const avg = rows.length ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0;
  return {
    average: Math.round(avg * 10) / 10, count: rows.length,
    reviews: rows.map(r => ({ id: r.id, name: r.name, rating: r.rating, text: r.text, date: r.created_at })),
  };
});

export const POST = route(async ({ user, params, body }) => {
  let name = String(body.name || '').trim();
  if (user) { const [u] = await sql`select name from users where id = ${user.id}`; if (u) name = u.name; }
  const text = String(body.text || '').trim().slice(0, 500), rating = parseInt(body.rating);
  if (!name || !text || !(rating >= 1 && rating <= 5)) throw bad('Nom, note (1 à 5) et avis requis');
  const id = Number(params.id);
  const [p] = await sql`select id from products where id = ${id}`;
  if (!p) throw bad('Produit introuvable', 404);
  await sql`insert into reviews (product_id, user_id, name, rating, text)
    values (${id}, ${user?.id ?? null}, ${name.slice(0, 40)}, ${rating}, ${text})`;
  return { ok: true };
});
