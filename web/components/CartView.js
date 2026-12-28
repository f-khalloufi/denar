'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useLang } from '@/components/Lang';

export default function CartView({ cart, setCart, products, pays, user, reload }) {
  const { t, money, tr } = useLang();
  const payLabel = m => t('pay.' + m.code) === 'pay.' + m.code ? m.label : t('pay.' + m.code);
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
      <h3>{t('orderConfirmed')}</h3>
      <p>{t('thanksOrder', { name: f.name, id: done.order.id, total: money(done.order.total) })}</p>
      <p><b>{payLabel({ code: done.pay, label: done.payment.label })}</b></p>
      {done.payment.info && <p className="mut">{done.payment.info}</p>}
      <p className="mut">{done.pay === 'cod' ? t('payOnDelivery') : t('payRef', { id: done.order.id })}</p>
    </>
  );
  return (
    <>
      <h3>{t('cart')}</h3>
      {lines.map(l => (
        <div className="row" key={l.i}>
          <span className="g"><bdi>{tr(l.p)}</bdi>{l.c.color && ' - ' + l.c.color}{l.c.nicotine && ' - ' + l.c.nicotine}<br /><span className="price"><bdi>{money(l.p.price)}</bdi></span></span>
          <span className="qty" dir="ltr">
            <button className="btn alt" onClick={() => change(l.i, -1, l.p.stock)} aria-label={t('less')}>−</button>{l.c.q}
            <button className="btn alt" onClick={() => change(l.i, 1, l.p.stock)} aria-label={t('more')}>+</button>
          </span>
        </div>
      ))}
      {lines.length === 0 && <p className="mut">{t('cartEmpty')}</p>}
      {lines.length > 0 && <>
        <p><b>{t('total')} : <bdi>{money(total)}</bdi></b> <span className="mut">{t('deliveryTbc')}</span></p>
        <label>{t('fullName')}<input autoComplete="name" value={f.name} onChange={set('name')} /></label>
        <label>{t('phone')}<input type="tel" dir="ltr" autoComplete="tel" value={f.phone} onChange={set('phone')} /></label>
        <label>{t('deliveryAddress')}<textarea rows="2" value={f.address} onChange={set('address')} /></label>
        <fieldset><legend>{t('paymentMethod')}</legend>
          {(pays.length ? pays : [{ code: 'cod', label: 'Paiement à la livraison' }]).map(m => (
            <label className="pm" key={m.code}>
              <input type="radio" name="pm" checked={pay === m.code} onChange={() => setF({ ...f, pay: m.code })} /> {payLabel(m)}
            </label>
          ))}
        </fieldset>
        <p className="err">{err}</p>
        <button className="btn" style={{ width: '100%' }} onClick={submit}>{t('confirmOrder')}</button>
      </>}
    </>
  );
}
