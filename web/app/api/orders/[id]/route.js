import { route, bad, setOrderStatus } from '@/lib/server';

const STATUS = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export const PATCH = route(async ({ params, body }) => {
  if (!STATUS.includes(body.status)) throw bad('Statut invalide');
  await setOrderStatus(Number(params.id), body.status);
  return { ok: true };
}, { admin: true });
