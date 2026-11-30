import { NextResponse } from 'next/server';
import { SignJWT, jwtVerify } from 'jose';
import { init, sql } from './db';

const key = () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET manquant');
  return new TextEncoder().encode(process.env.JWT_SECRET);
};
class HttpError extends Error { constructor(m, status) { super(m); this.status = status; } }
export const bad = (m, status = 400) => new HttpError(m, status);
export const sign = u => new SignJWT({ id: u.id, role: u.role }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('7d').sign(key());

// Enveloppe commune : base prête, connexion, droits, JSON, erreurs
export function route(fn, { auth = false, admin = false } = {}) {
  return async (req, ctx) => {
    try {
      await init();
      let user = null;
      const token = (req.headers.get('authorization') || '').split(' ')[1];
      if (token) {
        try { user = (await jwtVerify(token, key())).payload; }
        catch { /* jeton expiré ou invalide : traité comme visiteur */ }
      }
      if ((auth || admin) && !user) throw bad('Connexion requise', 401);
      if (admin && user.role !== 'ADMIN') throw bad('Accès refusé', 403);
      const params = ctx?.params ? await ctx.params : {};
      const isJson = (req.headers.get('content-type') || '').includes('json');
      const body = isJson ? await req.json().catch(() => ({})) : {};
      return NextResponse.json(await fn({ req, user, params, body }));
    } catch (e) {
      if (e.code === '23505') return NextResponse.json({ error: 'Cette valeur existe déjà' }, { status: 409 });
      if (!e.status) console.error(e);
      return NextResponse.json({ error: e.status ? e.message : 'Erreur serveur' }, { status: e.status || 500 });
    }
  };
}

export const userOut = u => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, address: u.address, role: u.role });

// ---------- produits ----------
export const productRows = id => sql`
  select p.*, c.name as category, coalesce(r.avg, 0) as rating, coalesce(r.n, 0) as review_count
  from products p
  left join categories c on c.id = p.category_id
  left join (select product_id, avg(rating) as avg, count(*) as n from reviews group by product_id) r on r.product_id = p.id
  where p.active and (${id}::int is null or p.id = ${id})
  order by p.id desc`;
export const productOut = p => ({
  id: p.id, name: p.name, description: p.description, price: Number(p.price), stock: p.stock,
  images: p.images, colors: p.colors, nicotine: p.nicotine, specs: p.specs, category: p.category,
  rating: Math.round(Number(p.rating) * 10) / 10, reviewCount: Number(p.review_count),
});
const list = v => (Array.isArray(v) ? v : String(v || '').split(',')).map(s => String(s).trim()).filter(Boolean).slice(0, 10);
export async function readProduct(b) {
  const price = Number(b.price);
  if (!String(b.name || '').trim() || b.price === '' || !(price >= 0)) throw bad('Nom et prix requis');
  let categoryId = null;
  if (b.category) {
    const [c] = await sql`insert into categories (name) values (${String(b.category).trim()})
      on conflict (name) do update set name = excluded.name returning id`;
    categoryId = c.id;
  }
  return {
    name: String(b.name).trim(), description: String(b.description || ''), price,
    stock: Math.max(0, parseInt(b.stock) || 0), specs: String(b.specs || ''), categoryId,
    images: Array.isArray(b.images) ? b.images.map(String).slice(0, 3) : [],
    colors: list(b.colors), nicotine: list(b.nicotine),
  };
}

// ---------- commandes ----------
export async function listOrders(uid = null) {
  const rows = await sql`
    select o.*, coalesce(json_agg(json_build_object('name', i.name, 'color', i.color, 'nicotine', i.nicotine,
      'quantity', i.quantity, 'price', i.price) order by i.id) filter (where i.id is not null), '[]'::json) as items
    from orders o left join order_items i on i.order_id = o.id
    where (${uid}::int is null or o.user_id = ${uid})
    group by o.id order by o.id desc`;
  return rows.map(o => ({
    id: o.id, customerName: o.customer_name, phone: o.phone, address: o.address, total: Number(o.total),
    payment: o.payment, status: o.status, createdAt: o.created_at, items: o.items,
  }));
}
