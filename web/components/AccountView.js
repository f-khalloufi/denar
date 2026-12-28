'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useLang } from '@/components/Lang';

export default function AccountView({ user, onSession, onLogout, onAdmin }) {
  const { t, money, date } = useLang();
  const [mode, setMode] = useState('l');
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '' });
  const [p, setP] = useState({ name: user?.name || '', phone: user?.phone || '', address: user?.address || '', newPassword: '' });
  const [orders, setOrders] = useState([]);
  const [msg, setMsg] = useState('');
  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    if (user && !isAdmin) api('/orders/mine').then(setOrders).catch(() => {});
  }, [user]);

  async function auth(e) {
    e.preventDefault();
    try {
      const d = await api('/auth/' + (mode === 'l' ? 'login' : 'register'), { method: 'POST', body: f });
      onSession(d.token, d.user);
    } catch (x) { setMsg(x.message); }
  }
  async function save(e) {
    e.preventDefault();
    try {
      const body = { name: p.name, phone: p.phone, address: p.address };
      if (p.newPassword) body.newPassword = p.newPassword;
      onSession(localStorage.getItem('dt'), await api('/me', { method: 'PUT', body }), true);
      setP({ ...p, newPassword: '' }); setMsg(t('profileSaved'));
    } catch (x) { setMsg(x.message); }
  }

  if (!user) {
    const l = mode === 'l';
    return (
      <>
        <h3>{t(l ? 'login' : 'createAccount')}</h3>
        <form onSubmit={auth}>
          {!l && <>
            <label>{t('fullName')}<input required autoComplete="name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
            <label>{t('phone')}<input required type="tel" dir="ltr" autoComplete="tel" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></label>
          </>}
          <label>{t('email')}<input required type="email" dir="ltr" autoComplete="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></label>
          <label>{t('password')}<input required type="password" dir="ltr" minLength={l ? undefined : 6} autoComplete={l ? 'current-password' : 'new-password'}
            value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></label>
          <p className="err">{msg}</p>
          <button className="btn" style={{ width: '100%' }}>{t(l ? 'signIn' : 'createMine')}</button>
        </form>
        <p className="mut" style={{ textAlign: 'center' }}>
          <a href="#" style={{ color: 'inherit' }} onClick={e => { e.preventDefault(); setMode(l ? 'r' : 'l'); setMsg(''); }}>
            {t(l ? 'noAccount' : 'haveAccount')}</a>
        </p>
      </>
    );
  }
  return (
    <>
      <h3>{t(isAdmin ? 'adminProfile' : 'myProfile')}</h3>
      {isAdmin && <button className="btn" style={{ width: '100%', marginBottom: 12 }} onClick={onAdmin}>{t('openAdmin')}</button>}
      <form onSubmit={save}>
        <label>{t('name')}<input required value={p.name} onChange={e => setP({ ...p, name: e.target.value })} /></label>
        <label>{t('phone')}<input type="tel" dir="ltr" value={p.phone} onChange={e => setP({ ...p, phone: e.target.value })} /></label>
        {!isAdmin && <label>{t('deliveryAddress')}<textarea rows="2" value={p.address} onChange={e => setP({ ...p, address: e.target.value })} /></label>}
        <label>{t('email')}<input value={user.email} dir="ltr" disabled /></label>
        <label>{t('newPwOpt')}<input type="password" minLength="6" autoComplete="new-password"
          value={p.newPassword} onChange={e => setP({ ...p, newPassword: e.target.value })} /></label>
        <p className="err">{msg}</p>
        <button className="btn" style={{ width: '100%' }}>{t('save')}</button>
      </form>
      {!isAdmin && <>
        <h4>{t('myOrders')}</h4>
        {orders.map(o => (
          <div className="row" key={o.id}>
            <span className="g">{t('orderNo', { id: o.id })} · {date(o.createdAt)}<br />
              <span className="mut">{o.items.map(i => `${i.name}${i.color ? ' ' + i.color : ''} ×${i.quantity}`).join(', ')}</span></span>
            <span><bdi>{money(o.total)}</bdi></span><span className="pill">{t('st.' + o.status)}</span>
          </div>
        ))}
        {orders.length === 0 && <p className="mut">{t('noOrders')}</p>}
      </>}
      <button className="btn alt" style={{ width: '100%', marginTop: 12 }} onClick={onLogout}>{t('logout')}</button>
    </>
  );
}
