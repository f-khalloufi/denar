import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import bcrypt from 'bcryptjs';
import { bad } from './errors';

export { FieldValue };

// ---------- connexion Firestore (créée à la demande) ----------
let client;
export function db() {
  if (client) return client;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT manquant');
  let account;
  try { account = JSON.parse(raw); }
  catch {
    try { account = JSON.parse(Buffer.from(raw, 'base64').toString('utf8')); }
    catch { throw new Error('FIREBASE_SERVICE_ACCOUNT invalide : colle tout le contenu du fichier JSON'); }
  }
  account.private_key = String(account.private_key || '').replace(/\\n/g, '\n');
  client = getFirestore(getApps()[0] || initializeApp({ credential: cert(account) }));
  return client;
}
export const col = name => db().collection(name);

// ---------- numéros (1, 2, 3...) pour garder des identifiants simples ----------
// À appeler dans une transaction, après toutes les lectures et avant les écritures.
export async function reserveId(tx, name) {
  const ref = col('meta').doc('counters');
  const snap = await tx.get(ref);
  const n = ((snap.exists && snap.data()[name]) || 0) + 1;
  tx.set(ref, { [name]: n }, { merge: true });
  return n;
}
// Crée un document avec le prochain numéro et renvoie ce numéro
export const createDoc = (name, data) =>
  db().runTransaction(async tx => {
    const id = await reserveId(tx, name);
    tx.set(col(name).doc(String(id)), data);
    return id;
  });
export const row = d => ({ id: Number(d.id), ...d.data() });
export const now = () => new Date().toISOString();

// ---------- utilisateurs (email unique garanti par le document emails/<email>) ----------
const emailRef = email => col('emails').doc(encodeURIComponent(email.trim().toLowerCase()));

export async function getUser(id) {
  const s = await col('users').doc(String(id)).get();
  return s.exists ? row(s) : null;
}
export async function userByEmail(email) {
  const e = await emailRef(email).get();
  return e.exists ? getUser(e.data().userId) : null;
}
export function createUser({ name, email, password, phone = null, address = null, role = 'CLIENT' }) {
  email = email.trim().toLowerCase();
  const eref = emailRef(email);
  return db().runTransaction(async tx => {
    if ((await tx.get(eref)).exists) throw bad('Cet email est déjà utilisé', 409);
    const id = await reserveId(tx, 'users');
    const user = { name, email, password, phone, address, role, createdAt: now() };
    tx.set(col('users').doc(String(id)), user);
    tx.set(eref, { userId: id });
    return { id, ...user };
  });
}

// ---------- données de départ, créées au premier appel ----------
const PAYMENTS = [
  { code: 'cod', label: 'Paiement à la livraison', info: '', enabled: true },
  { code: 'bank', label: 'Virement bancaire', info: 'RIB : (à compléter dans Admin)', enabled: false },
  { code: 'd17', label: 'D17 / Flouci', info: 'Numéro : (à compléter dans Admin)', enabled: false },
];

let ready;
export function init() {
  if (!ready) ready = setup().catch(e => { ready = null; throw e; });
  return ready;
}
async function setup() {
  const admins = await col('users').where('role', '==', 'ADMIN').limit(1).get();
  if (admins.empty) {
    const email = process.env.ADMIN_EMAIL, pw = process.env.ADMIN_PASSWORD;
    if (!email || !pw) throw new Error('ADMIN_EMAIL et ADMIN_PASSWORD manquants');
    try { await createUser({ name: 'Admin', email, password: await bcrypt.hash(pw, 10), role: 'ADMIN' }); }
    catch (e) {
      if (e.status !== 409) throw e;   // l'email existe déjà : on le passe administrateur
      const u = await userByEmail(email);
      await col('users').doc(String(u.id)).update({ role: 'ADMIN' });
    }
  }
  if ((await col('categories').limit(1).get()).empty)
    for (const name of ['Portefeuilles', 'Puffs']) await createDoc('categories', { name });
  if ((await col('payment_methods').limit(1).get()).empty)
    await Promise.all(PAYMENTS.map(m => col('payment_methods').doc(m.code).set(m)));
}
