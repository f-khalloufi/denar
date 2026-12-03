import { col, getUser } from '@/lib/db';
import { route, bad, listOrders, placeOrder } from '@/lib/server';

export const GET = route(async () => listOrders(), { admin: true });

// Commande invité ou connecté : prix et stock vérifiés côté serveur
export const POST = route(async ({ user, body }) => {
  const u = user ? await getUser(user.id) : null;
  const customerName = String(body.customerName || u?.name || '').trim();
  const phone = String(body.phone || u?.phone || '').trim();
  const address = String(body.address || u?.address || '').trim();
  const code = String(body.payment || 'cod');
  if (!Array.isArray(body.items) || !body.items.length || !customerName || !/^[0-9+\s]{8,}$/.test(phone) || !address)
    throw bad('Nom, téléphone valide, adresse et panier requis');
  const pmSnap = await col('payment_methods').doc(code).get();
  if (!pmSnap.exists || !pmSnap.data().enabled) throw bad('Mode de paiement indisponible');
  const pm = pmSnap.data();
  const order = await placeOrder({ items: body.items, customerName, phone, address, code, userId: u?.id });
  return { order, payment: { label: pm.label, info: pm.info } };
});
