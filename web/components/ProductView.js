'use client';
import { useEffect, useState } from 'react';
import { api, money, stars } from '@/lib/api';

export default function ProductView({ product: p, user, onAdd, reload }) {
  const [color, setColor] = useState(p.colors[0] || '');
  const [nic, setNic] = useState(p.nicotine[0] || '');
  const [qty, setQty] = useState(1);
  const [rv, setRv] = useState({ reviews: [], count: 0, average: 0 });
  const [f, setF] = useState({ rating: 5, text: '', name: '' });
  const [err, setErr] = useState('');
  const isAdmin = user?.role === 'ADMIN';

  const loadReviews = () => api(`/products/${p.id}/reviews`).then(setRv).catch(() => {});
  useEffect(() => { loadReviews(); }, [p.id]);

  async function postReview(e) {
    e.preventDefault();
    try {
      await api(`/products/${p.id}/reviews`, { method: 'POST', body: f });
      setF({ rating: 5, text: '', name: '' }); setErr('');
      loadReviews(); reload();
    } catch (x) { setErr(x.message); }
  }
  async function delReview(id) { await api('/reviews/' + id, { method: 'DELETE' }); loadReviews(); reload(); }

  const specs = p.specs.split('\n').map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1)]).filter(a => a[0] && a[1]);
  return (
    <>
      {p.images.length > 0
        ? <div className="gal">{p.images.map((u, i) => <img key={u} src={u} alt={`${p.name} ${i + 1}`} />)}</div>
        : <div className="pic" style={{ background: 'linear-gradient(135deg,#3b2418,#8a5a36)' }}>DENAR</div>}
      <h3 style={{ marginTop: 12 }}>{p.name}</h3>
      <p className="price" style={{ fontSize: 22, margin: 0 }}>{money(p.price)} <span className="mut">TTC</span></p>
      <p className={p.stock > 0 ? 'ok' : 'err'} style={{ margin: '4px 0 12px' }}>{p.stock > 0 ? '● En stock' : '● Épuisé'}</p>

      {p.colors.length > 0 && <label>Couleur
        <select value={color} onChange={e => setColor(e.target.value)}>{p.colors.map(c => <option key={c}>{c}</option>)}</select></label>}
      {p.nicotine.length > 0 && <label>Taux de nicotine
        <select value={nic} onChange={e => setNic(e.target.value)}>{p.nicotine.map(c => <option key={c}>{c}</option>)}</select></label>}
      <label>Quantité
        <input type="number" min="1" max={Math.max(1, p.stock)} value={qty} onChange={e => setQty(Math.max(1, +e.target.value || 1))} /></label>
      <button className="btn" style={{ width: '100%' }} disabled={p.stock < 1}
        onClick={() => onAdd({ productId: p.id, color: color || null, nicotine: nic || null, q: Math.min(p.stock, qty) })}>
        Ajouter au panier · {money(p.price)}
      </button>

      <h4>Description</h4>
      <p className="mut">{p.description}</p>
      {specs.length > 0 && <>
        <h4>Fiche technique</h4>
        {specs.map(([k, v]) => <div className="row" key={k}><span className="g mut">{k}</span><span>{v.trim()}</span></div>)}
      </>}
      {p.category === 'Puffs' && <p className="warn">⚠ Produit contenant de la nicotine, substance addictive. Interdit aux moins de 18 ans. Tenir hors de portée des enfants. Déconseillé aux femmes enceintes ou allaitantes.</p>}

      <h4>Avis clients{rv.count > 0 && ` · ${rv.average}/5 (${rv.count})`}</h4>
      {rv.reviews.map(r => (
        <div className="row" style={{ alignItems: 'flex-start' }} key={r.id}>
          <span className="g"><b>{r.name}</b> <span className="rate">{stars(r.rating)}</span><br />{r.text}<br />
            <span className="mut">{new Date(r.date).toLocaleDateString('fr-FR')}</span></span>
          {isAdmin && <button className="btn del" onClick={() => delReview(r.id)}>Supprimer</button>}
        </div>
      ))}
      {rv.count === 0 && <p className="mut">Aucun avis pour le moment.</p>}
      <form onSubmit={postReview} style={{ marginTop: 12 }}>
        <label>Votre note
          <select value={f.rating} onChange={e => setF({ ...f, rating: +e.target.value })}>
            <option value="5">★★★★★ Excellent</option><option value="4">★★★★☆ Bien</option><option value="3">★★★☆☆ Moyen</option>
            <option value="2">★★☆☆☆ Décevant</option><option value="1">★☆☆☆☆ Mauvais</option>
          </select></label>
        {!user && <label>Votre nom<input required maxLength="40" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>}
        <label>Votre avis<textarea required rows="3" maxLength="500" value={f.text} onChange={e => setF({ ...f, text: e.target.value })} /></label>
        <p className="err">{err}</p>
        <button className="btn alt" style={{ width: '100%' }}>Publier mon avis</button>
      </form>
    </>
  );
}
