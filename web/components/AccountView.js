'use client';
import { useEffect, useState } from 'react';
import { api, money, ST } from '@/lib/api';

export default function AccountView({ user, onSession, onLogout, onAdmin }) {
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
      setP({ ...p, newPassword: '' }); setMsg('Profil enregistré.');
    } catch (x) { setMsg(x.message); }
  }

  if (!user) {
    const l = mode === 'l';
    return (
      <>
        <h3>{l ? 'Connexion' : 'Créer un compte'}</h3>
        <form onSubmit={auth}>
          {!l && <>
            <label>Nom complet<input required autoComplete="name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
            <label>Téléphone<input required type="tel" autoComplete="tel" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></label>
          </>}
          <label>Email<input required type="email" autoComplete="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></label>
          <label>Mot de passe<input required type="password" minLength={l ? undefined : 6} autoComplete={l ? 'current-password' : 'new-password'}
            value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></label>
          <p className="err">{msg}</p>
          <button className="btn" style={{ width: '100%' }}>{l ? 'Se connecter' : 'Créer mon compte'}</button>
        </form>
        <p className="mut" style={{ textAlign: 'center' }}>
          <a href="#" style={{ color: 'inherit' }} onClick={e => { e.preventDefault(); setMode(l ? 'r' : 'l'); setMsg(''); }}>
            {l ? 'Pas de compte ? Créer un compte' : 'Déjà un compte ? Se connecter'}</a>
        </p>
      </>
    );
  }
  return (
    <>
      <h3>{isAdmin ? 'Profil administrateur' : 'Mon profil'}</h3>
      {isAdmin && <button className="btn" style={{ width: '100%', marginBottom: 12 }} onClick={onAdmin}>Ouvrir le panneau admin</button>}
      <form onSubmit={save}>
        <label>Nom<input required value={p.name} onChange={e => setP({ ...p, name: e.target.value })} /></label>
        <label>Téléphone<input type="tel" value={p.phone} onChange={e => setP({ ...p, phone: e.target.value })} /></label>
        {!isAdmin && <label>Adresse de livraison<textarea rows="2" value={p.address} onChange={e => setP({ ...p, address: e.target.value })} /></label>}
        <label>Email<input value={user.email} disabled /></label>
        <label>Nouveau mot de passe (facultatif)<input type="password" minLength="6" autoComplete="new-password"
          value={p.newPassword} onChange={e => setP({ ...p, newPassword: e.target.value })} /></label>
        <p className="err">{msg}</p>
        <button className="btn" style={{ width: '100%' }}>Enregistrer</button>
      </form>
      {!isAdmin && <>
        <h4>Mes commandes</h4>
        {orders.map(o => (
          <div className="row" key={o.id}>
            <span className="g">n°{o.id} · {new Date(o.createdAt).toLocaleDateString('fr-FR')}<br />
              <span className="mut">{o.items.map(i => `${i.name}${i.color ? ' ' + i.color : ''} ×${i.quantity}`).join(', ')}</span></span>
            <span>{money(o.total)}</span><span className="pill">{ST[o.status]}</span>
          </div>
        ))}
        {orders.length === 0 && <p className="mut">Aucune commande.</p>}
      </>}
      <button className="btn alt" style={{ width: '100%', marginTop: 12 }} onClick={onLogout}>Se déconnecter</button>
    </>
  );
}
