'use client';
import { useState } from 'react';
import { api, money } from '@/lib/api';

export default function CartView({ cart, setCart, products, pays, user, reload }) {
  const lines = cart.map((c, i) => ({ c, i, p: products.find(x => x.id === c.productId) })).filter(l => l.p);
  const total = lines.reduce((a, l) => a + l.p.price * l.c.q, 0);
  const [f, setF] = useState({ name: user?.name || '', phone: user?.phone || '', address: user?.address || '', pay: 'cod' });
  const [err, setErr] = useState('');
  const [done, setDone] = useState(null);
  const pay = pays.find(m => m.code === f.pay) ? f.pay : pays[0]?.code || 'cod';
  const set = k => e => setF({ ...f, [k]: e.target.value });

  const change = (idx, d, max) =>
    setCart(cart.map((c, i) => (i === idx ? { ...c, q: Math.min(max, c.q + d) } : c)).filter(c => c.q > 0));

  async function submit() {
    try {
      const d = await api('/orders', { method: 'POST', body: {
        customerName: f.name, phone: f.phone, address: f.address, payment: pay,
        items: cart.map(c => ({ productId: c.productId, quantity: c.q, color: c.color, nicotine: c.nicotine })) } });
      setCart([]); setDone({ ...d, pay }); reload();
    } catch (e) { setErr(e.message); }
  }

  if (done) return (
    <>
      <h3>Commande confirmée</h3>
      <p>Merci {f.name} ! Commande n°{done.order.id} : {money(done.order.total)}.</p>
      <p><b>{done.payment.label}</b></p>
      {done.payment.info && <p className="mut">{done.payment.info}</p>}
      <p className="mut">{done.pay === 'cod' ? 'Vous payez à la réception.' : `Indiquez le numéro de commande ${done.order.id} dans votre paiement.`}</p>
    </>
  );
  return (
    <>
      <h3>Panier</h3>
      {lines.map(l => (
        <div className="row" key={l.i}>
          <span className="g">{l.p.name}{l.c.color && ' - ' + l.c.color}{l.c.nicotine && ' - ' + l.c.nicotine}<br /><span className="price">{money(l.p.price)}</span></span>
          <span className="qty">
            <button className="btn alt" onClick={() => change(l.i, -1, l.p.stock)} aria-label="Moins">−</button>{l.c.q}
            <button className="btn alt" onClick={() => change(l.i, 1, l.p.stock)} aria-label="Plus">+</button>
          </span>
        </div>
      ))}
      {lines.length === 0 && <p className="mut">Votre panier est vide.</p>}
      {lines.length > 0 && <>
        <p><b>Total : {money(total)}</b> <span className="mut">(livraison à confirmer)</span></p>
        <label>Nom complet<input autoComplete="name" value={f.name} onChange={set('name')} /></label>
        <label>Téléphone<input type="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} /></label>
        <label>Adresse de livraison<textarea rows="2" value={f.address} onChange={set('address')} /></label>
        <fieldset><legend>Mode de paiement</legend>
          {(pays.length ? pays : [{ code: 'cod', label: 'Paiement à la livraison' }]).map(m => (
            <label className="pm" key={m.code}>
              <input type="radio" name="pm" checked={pay === m.code} onChange={() => setF({ ...f, pay: m.code })} /> {m.label}
            </label>
          ))}
        </fieldset>
        <p className="err">{err}</p>
        <button className="btn" style={{ width: '100%' }} onClick={submit}>Confirmer la commande</button>
      </>}
    </>
  );
}
