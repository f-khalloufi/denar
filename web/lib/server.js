import { NextResponse } from 'next/server';
import { SignJWT, jwtVerify } from 'jose';
import { init, col, db, row, now, createDoc, reserveId, FieldValue, getUser } from './db';
import { bad } from './errors';

export { bad };

const key = () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET manquant');
  return new TextEncoder().encode(process.env.JWT_SECRET);
};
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
      if ((auth || admin) && user) {
        const fresh = await getUser(Number(user.id));
        if (!fresh) throw bad('Compte introuvable', 401);
        user = { id: fresh.id, role: fresh.role };
      }
      if (admin && user.role !== 'ADMIN') throw bad('Accès refusé', 403);
      const params = ctx?.params ? await ctx.params : {};
      const isJson = (req.headers.get('content-type') || '').includes('json');
      const body = isJson ? await req.json().catch(() => ({})) : {};
      return NextResponse.json(await fn({ req, user, params, body }));
    } catch (e) {
      if (!e.status) console.error(e);
      return NextResponse.json({ error: e.status ? e.message : 'Erreur serveur' }, { status: e.status || 500 });
    }
  };
}

export const userOut = u => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, address: u.address, role: u.role });

// ---------- produits ----------
async function categoryNames() {
  const s = await col('categories').get();
  return Object.fromEntries(s.docs.map(d => [Number(d.id), d.data().name]));
}
const productOut = (p, cats) => ({
  id: p.id, name: p.name, description: p.description, price: p.price, stock: p.stock,
  // traductions facultatives (le français reste la langue par défaut)
  name_ar: p.name_ar || '', name_en: p.name_en || '', description_ar: p.description_ar || '', description_en: p.description_en || '',
  images: p.images, colors: p.colors, nicotine: p.nicotine, specs: p.specs,
  category: cats[p.categoryId] ?? null,
  rating: p.reviewCount ? Math.round((p.ratingSum / p.reviewCount) * 10) / 10 : 0,
  reviewCount: p.reviewCount || 0,
});
export async function listProducts() {
  const [snap, cats] = await Promise.all([col('products').where('active', '==', true).get(), categoryNames()]);
  return snap.docs.map(row).sort((a, b) => b.id - a.id).map(p => productOut(p, cats));
}
export async function getProduct(id) {
  const [s, cats] = await Promise.all([col('products').doc(String(id)).get(), categoryNames()]);
  if (!s.exists || !s.data().active) throw bad('Produit introuvable', 404);
  return productOut(row(s), cats);
}
export const MAX_IMAGES = 6;
const list = v => (Array.isArray(v) ? v : String(v || '').split(',')).map(s => String(s).trim()).filter(Boolean).slice(0, 10);
export async function categoryIdByName(name) {
  const s = await col('categories').where('name', '==', name).limit(1).get();
  return s.empty ? createDoc('categories', { name }) : Number(s.docs[0].id);
}
export async function readProduct(b) {
  const price = Number(b.price);
  if (!String(b.name || '').trim() || b.price === '' || !(price >= 0)) throw bad('Nom et prix requis');
  return {
    name: String(b.name).trim(), description: String(b.description || ''), price,
    name_ar: String(b.name_ar || '').trim().slice(0, 120), name_en: String(b.name_en || '').trim().slice(0, 120),
    description_ar: String(b.description_ar || '').slice(0, 3000), description_en: String(b.description_en || '').slice(0, 3000),
    stock: Math.max(0, parseInt(b.stock) || 0), specs: String(b.specs || ''),
    categoryId: b.category ? await categoryIdByName(String(b.category).trim()) : null,
    images: Array.isArray(b.images) ? b.images.map(String).filter(u => /^(https?:\/\/|\/)/.test(u)).slice(0, MAX_IMAGES) : [],
    colors: list(b.colors), nicotine: list(b.nicotine),
  };
}
export async function createProduct(b) {
  const id = await createDoc('products', { ...(await readProduct(b)), active: true, ratingSum: 0, reviewCount: 0, createdAt: now() });
  return getProduct(id);
}

// ---------- commandes ----------
export async function listOrders(uid = null) {
  const snap = await (uid ? col('orders').where('userId', '==', uid) : col('orders')).get();
  return snap.docs.map(row).sort((a, b) => b.id - a.id).map(o => ({
    id: o.id, customerName: o.customerName, phone: o.phone, address: o.address, total: o.total,
    payment: o.payment, status: o.status, createdAt: o.createdAt, items: o.items,
  }));
}

const sumBy = items => items.reduce((m, i) => ((m[i.productId] = (m[i.productId] || 0) + i.quantity), m), {});

// Création atomique : prix, stock et numéro de commande dans la même transaction
export async function placeOrder({ items, customerName, phone, address, code, userId }) {
  const wanted = items.slice(0, 50).map(i => ({
    productId: Number(i.productId), quantity: parseInt(i.quantity), color: i.color || null, nicotine: i.nicotine || null }));
  if (wanted.some(i => !Number.isInteger(i.productId) || !Number.isInteger(i.quantity) || !(i.quantity > 0)))
    throw bad('Quantité invalide');
  const ids = [...new Set(wanted.map(i => i.productId))];
  return db().runTransaction(async tx => {
    const snaps = await tx.getAll(...ids.map(id => col('products').doc(String(id))));
    const products = {};
    snaps.forEach((s, k) => { if (s.exists && s.data().active) products[ids[k]] = s.data(); });
    const need = {}, lines = [];
    let total = 0;
    for (const i of wanted) {
      const p = products[i.productId];
      if (!p) throw bad('Produit indisponible');
      if (p.colors.length && !p.colors.includes(i.color)) throw bad('Choisissez une couleur valide pour ' + p.name);
      if (p.nicotine.length && !p.nicotine.includes(i.nicotine)) throw bad('Choisissez un taux valide pour ' + p.name);
      need[i.productId] = (need[i.productId] || 0) + i.quantity;
      if (p.stock < need[i.productId]) throw bad('Stock insuffisant : ' + p.name);
      total += p.price * i.quantity;
      lines.push({ productId: i.productId, name: p.name, color: i.color, nicotine: i.nicotine, quantity: i.quantity, price: p.price });
    }
    total = Math.round(total * 1000) / 1000;
    const id = await reserveId(tx, 'orders');
    for (const pid of ids) tx.update(col('products').doc(String(pid)), { stock: FieldValue.increment(-need[pid]) });
    tx.set(col('orders').doc(String(id)), {
      userId: userId ?? null, customerName, phone, address, total, payment: code, status: 'PENDING',
      createdAt: now(), items: lines, productIds: ids });
    return { id, total };
  });
}

// Changement de statut ; une annulation remet le stock
export function setOrderStatus(id, status) {
  return db().runTransaction(async tx => {
    const ref = col('orders').doc(String(id));
    const s = await tx.get(ref);
    if (!s.exists) throw bad('Commande introuvable', 404);
    const o = s.data();
    if (o.status === 'CANCELLED') throw bad('Une commande annulée ne peut plus changer');
    let back = [];
    if (status === 'CANCELLED') {
      const q = sumBy(o.items), ids = Object.keys(q);
      const refs = ids.map(pid => col('products').doc(pid));
      const snaps = refs.length ? await tx.getAll(...refs) : [];
      back = snaps.map((p, k) => (p.exists ? [refs[k], q[ids[k]]] : null)).filter(Boolean);
    }
    tx.update(ref, { status });
    for (const [pref, qty] of back) tx.update(pref, { stock: FieldValue.increment(qty) });
  });
}
