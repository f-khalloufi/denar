'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, stars } from '@/lib/api';
import { useLang } from '@/components/Lang';
import Modal from '@/components/Modal';
import ProductView from '@/components/ProductView';
import CartView from '@/components/CartView';
import AccountView from '@/components/AccountView';
import AdminView from '@/components/AdminView';

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

export default function Home() {
  const [cats, setCats] = useState([]);
  const [products, setProducts] = useState([]);
  const [pays, setPays] = useState([]);
  const [cur, setCur] = useState('');
  const [q, setQ] = useState('');
  const [cart, setCart] = useState([]);
  const [user, setUser] = useState(null);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState('');
  const { t, money, tr, cat, lang, setLang, langs } = useLang();

  const reload = useCallback(async () => {
    try {
      const [c, p, m] = await Promise.all([api('/categories'), api('/products'), api('/payment-methods')]);
      setCats(c); setProducts(p); setPays(m); setError('');
      setCur(x => (c.find(k => k.name === x) ? x : c[0]?.name || ''));
    } catch (e) { setError(e.message); }
  }, []);

  useEffect(() => { setCart(read('dcart', [])); setUser(read('dme', null)); reload(); }, [reload]);
  useEffect(() => { localStorage.setItem('dcart', JSON.stringify(cart)); }, [cart]);

  const close = useCallback(() => setModal(null), []);
  const count = cart.reduce((a, i) => a + i.q, 0);
  const needle = q.trim().toLowerCase();
  const list = products.filter(p => (needle
    ? [p.name, p.name_ar, p.name_en].some(n => n && n.toLowerCase().includes(needle))
    : p.category === cur));

  function onSession(token, u, keepOpen) {
    localStorage.setItem('dt', token); localStorage.setItem('dme', JSON.stringify(u));
    setUser(u); if (!keepOpen) setModal({ type: 'account' });
  }
  function onLogout() {
    localStorage.removeItem('dt'); localStorage.removeItem('dme'); setUser(null); setModal(null);
  }
  function addToCart(item) {
    const i = cart.findIndex(c => c.productId === item.productId && c.color === item.color && c.nicotine === item.nicotine);
    const max = products.find(p => p.id === item.productId)?.stock ?? item.q;
    setCart(i >= 0 ? cart.map((c, k) => (k === i ? { ...c, q: Math.min(max, c.q + item.q) } : c)) : [...cart, item]);
    setModal({ type: 'cart' });
  }
  function pickCat(name) {
    setQ('');
    if (name === 'Puffs' && !localStorage.getItem('age18')) return setModal({ type: 'age' });
    setCur(name);
  }

  const product = modal?.type === 'product' ? products.find(p => p.id === modal.id) : null;
  return (
    <>
      <header>
        <svg className="logo" viewBox="0 0 120 120" aria-hidden="true">
          <rect width="120" height="120" rx="26" fill="#231f20" />
          <rect x="34" y="24" width="52" height="8" rx="3" fill="#e8531f" opacity=".5" />
          <rect x="29" y="33" width="62" height="8" rx="3" fill="#e8531f" />
          <rect x="22" y="42" width="72" height="52" rx="10" fill="#f5f5f5" />
          <rect x="60" y="58" width="46" height="20" rx="10" fill="#e8531f" />
          <circle cx="95" cy="68" r="4.5" fill="#f5f5f5" />
        </svg>
        <h1>DENAR</h1>
        <input id="q" type="search" placeholder={t('search')} aria-label={t('search')} value={q} onChange={e => setQ(e.target.value)} />
        <select className="lang" value={lang} onChange={e => setLang(e.target.value)} aria-label={t('language')}>
          {langs.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
        </select>
        <button className="hcart" onClick={() => setModal({ type: 'account' })}>{user ? user.name.split(' ')[0] : t('account')}</button>
        <button className="hcart" onClick={() => setModal({ type: 'cart' })}>{t('cart')} <span className="badge">{count}</span></button>
      </header>

      <main>
        <div className="cats">
          {cats.map(c => <button key={c.id} className={'chip' + (c.name === cur && !q ? ' on' : '')} onClick={() => pickCat(c.name)}>{cat(c.name)}</button>)}
        </div>
        <div className="hero"><h2>{q ? t('results') : cat(cur)}</h2></div>
        {error && <p className="err" style={{ padding: 14 }}>{t('error')} : {error}</p>}
        <div className="grid">
          {list.map(p => (
            <button className="tile" key={p.id} onClick={() => setModal({ type: 'product', id: p.id })}>
              {p.images[0]
                ? <img className="pic" src={p.images[0]} alt={tr(p)} />
                : <div className="pic" role="img" aria-label={tr(p)} style={{ background: 'linear-gradient(135deg,#3b2418,#8a5a36)' }}>DENAR</div>}
              <div className="t">
                <b><bdi>{tr(p)}</bdi></b><span className="price"><bdi>{money(p.price)}</bdi></span>
                {p.reviewCount > 0 && <div className="mut" style={{ fontSize: 12 }}><span className="rate">{stars(p.rating)}</span> {p.rating.toFixed(1)} ({p.reviewCount})</div>}
                {p.stock < 1 && <div className="sold">{t('soldOut')}</div>}
              </div>
            </button>
          ))}
          {!error && list.length === 0 && <p className="mut" style={{ padding: 14 }}>{t('noProducts')}</p>}
        </div>
      </main>

      <footer className="ft">
        <button onClick={() => setModal({ type: 'account' })}>{t('myAccount')}</button>
        <button onClick={() => setModal({ type: user?.role === 'ADMIN' ? 'admin' : 'account' })}>{t('admin')}</button>
        <span>{t('footer')}</span>
      </footer>

      {modal && (
        <Modal onClose={close}>
          {modal.type === 'product' && product && <ProductView key={product.id} product={product} user={user} onAdd={addToCart} reload={reload} />}
          {modal.type === 'cart' && <CartView cart={cart} setCart={setCart} products={products} pays={pays} user={user} reload={reload} />}
          {modal.type === 'account' && <AccountView key={user?.id || 'anon'} user={user} onSession={onSession} onLogout={onLogout} onAdmin={() => setModal({ type: 'admin' })} />}
          {modal.type === 'admin' && (user?.role === 'ADMIN'
            ? <AdminView products={products} cats={cats} cur={cur} reload={reload} />
            : <AccountView key={user?.id || 'anon'} user={user} onSession={onSession} onLogout={onLogout} onAdmin={() => setModal({ type: 'admin' })} />)}
          {modal.type === 'age' && (
            <>
              <h3>{t('ageTitle')}</h3>
              <p className="mut">{t('ageText')}</p>
              <button className="btn" style={{ width: '100%', marginBottom: 8 }}
                onClick={() => { localStorage.setItem('age18', '1'); setCur('Puffs'); setModal(null); }}>{t('enter')}</button>
              <button className="btn alt" style={{ width: '100%' }} onClick={close}>{t('leave')}</button>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
