import { col } from '@/lib/db';
import { route } from '@/lib/server';

const count = async q => (await q.count().get()).data().count;

export const GET = route(async () => {
  const [orders, products, customers, pending, all] = await Promise.all([
    count(col('orders')),
    count(col('products').where('active', '==', true)),
    count(col('users').where('role', '==', 'CLIENT')),
    count(col('orders').where('status', '==', 'PENDING')),
    col('orders').get(),
  ]);
  const revenue = all.docs.reduce((s, d) => (d.data().status === 'CANCELLED' ? s : s + d.data().total), 0);
  return { orders, products, customers, pending, revenue: Math.round(revenue * 1000) / 1000 };
}, { admin: true });
