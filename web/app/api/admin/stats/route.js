import { sql } from '@/lib/db';
import { route } from '@/lib/server';

export const GET = route(async () => {
  const [s] = await sql`select
    (select count(*)::int from orders) as orders,
    (select count(*)::int from products where active) as products,
    (select count(*)::int from users where role = 'CLIENT') as customers,
    (select count(*)::int from orders where status = 'PENDING') as pending,
    (select coalesce(sum(total), 0) from orders where status <> 'CANCELLED') as revenue`;
  return { ...s, revenue: Number(s.revenue) };
}, { admin: true });
