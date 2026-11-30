import { sql } from '@/lib/db';
import { route, bad } from '@/lib/server';

const STATUS = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export const PATCH = route(async ({ params, body }) => {
  const id = Number(params.id), status = body.status;
  if (!STATUS.includes(status)) throw bad('Statut invalide');
  const [o] = await sql`select status from orders where id = ${id}`;
  if (!o) throw bad('Commande introuvable', 404);
  if (o.status === 'CANCELLED') throw bad('Une commande annulée ne peut plus changer');
  await sql`update orders set status = ${status} where id = ${id}`;
  if (status === 'CANCELLED')   // le stock est remis
    await sql`update products p set stock = p.stock + i.q
      from (select product_id, sum(quantity) as q from order_items where order_id = ${id} group by product_id) i
      where p.id = i.product_id`;
  return { ok: true };
}, { admin: true });
