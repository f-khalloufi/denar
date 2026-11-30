// Appels à l'API du même site. Le jeton de connexion est gardé dans le navigateur.
export const getToken = () => (typeof localStorage === 'undefined' ? '' : localStorage.getItem('dt') || '');

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = { Authorization: 'Bearer ' + getToken() };
  if (!form) headers['Content-Type'] = 'application/json';
  const r = await fetch('/api' + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Erreur');
  return d;
}

export const money = n => Number(n).toFixed(3) + ' DT';
export const stars = n => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
export const ST = { PENDING: 'En attente', PAID: 'Payée', SHIPPED: 'Expédiée', DELIVERED: 'Livrée', CANCELLED: 'Annulée' };
