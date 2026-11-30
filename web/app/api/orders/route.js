import { sql } from '@/lib/db';
import { route, bad, listOrders } from '@/lib/server';

export const GET = route(async () => listOrders(), { admin: true });

// Commande invité ou connecté : prix et stock vérifiés côté serveur
export const POST = route(async ({ user, body }) => {
  const { items } = body;
  let u = null;
  if (user) [u] = await sql`select * from users where id = ${user.id}`;
  const customerName = String(body.customerName || u?.name || '').trim();
  const phone = String(body.phone || u?.phone || '').trim();
  const address = String(body.address || u?.address || '').trim();
  const code = String(body.payment || 'cod');
  if (!Array.isArray(items) || !items.length || !customerName || !/^[0-9+\s]{8,}$/.test(phone) || !address)
    throw bad('Nom, téléphone valide, adresse et panier requis');
  const [pm] = await sql`select * from payment_methods where code = ${code}`;
  if (!pm || !pm.enabled) throw bad('Mode de paiement indisponible');

  const taken = [], lines = [];
  let total = 0;
  try {
    for (const i of items) {
      const qty = parseInt(i.quantity);
      if (!(qty > 0)) throw bad('Quantité invalide');
      const [p] = await sql`select * from products where id = ${Number(i.productId)} and active`;
      if (!p) throw bad('Produit indisponible');
      const color = i.color || null, nicotine = i.nicotine || null;
      if (p.colors.length && !p.colors.includes(color)) throw bad('Choisissez une couleur valide pour ' + p.name);
      if (p.nicotine.length && !p.nicotine.includes(nicotine)) throw bad('Choisissez un taux valide pour ' + p.name);
      // Retrait du stock en une seule instruction : pas de survente possible
      const r = await sql`update products set stock = stock - ${qty} where id = ${p.id} and stock >= ${qty} returning id`;
      if (!r.length) throw bad('Stock insuffisant : ' + p.name);
      taken.push([p.id, qty]);
      total += Number(p.price) * qty;
      lines.push({ product_id: p.id, name: p.name, color, nicotine, quantity: qty, price: Number(p.price) });
    }
    const [o] = await sql`
      with o as (
        insert into orders (user_id, customer_name, phone, address, total, payment)
        values (${u?.id ?? null}, ${customerName}, ${phone}, ${address}, ${total}, ${code}) returning id)
      insert into order_items (order_id, product_id, name, color, nicotine, quantity, price)
      select o.id, x.product_id, x.name, x.color, x.nicotine, x.quantity, x.price
      from o, jsonb_to_recordset(${JSON.stringify(lines)}::jsonb)
        as x(product_id int, name text, color text, nicotine text, quantity int, price numeric)
      returning order_id`;
    return { order: { id: o.order_id, total }, payment: { label: pm.label, info: pm.info } };
  } catch (e) {
    for (const [id, q] of taken) await sql`update products set stock = stock + ${q} where id = ${id}`;
    throw e;
  }
});
