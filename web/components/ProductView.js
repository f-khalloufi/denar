'use client';
import { useEffect, useState } from 'react';
import { api, stars } from '@/lib/api';
import { useLang } from '@/components/Lang';

// Note de 1 à 5 en cliquant sur les étoiles (flèches du clavier aussi)
function StarInput({ value, onChange }) {
  const { t } = useLang();
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="starpick" role="radiogroup" aria-label={t('yourRating')} onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map(k => (
        <button key={k} type="button" role="radio" aria-checked={value === k}
          aria-label={`${t('starN', { n: k })} · ${t('r' + k)}`} title={t('r' + k)}
          className={k <= shown ? 'on' : ''}
          onMouseEnter={() => setHover(k)} onClick={() => onChange(k)}
          onKeyDown={e => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); onChange(Math.min(5, (value || 0) + 1)); }
            if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); onChange(Math.max(1, (value || 2) - 1)); }
          }}>★</button>
      ))}
      <span className="mut starword">{shown ? t('r' + shown) : ''}</span>
    </div>
  );
}

export default function ProductView({ product: p, user, onAdd, reload }) {
  const { t, money, date, tr, cat } = useLang();
  const [color, setColor] = useState(p.colors[0] || '');
  const [nic, setNic] = useState(p.nicotine[0] || '');
  const [qty, setQty] = useState(1);
  const [rv, setRv] = useState({ reviews: [], count: 0, average: 0 });
  const [f, setF] = useState({ rating: 0, text: '', name: '' });
  const [filter, setFilter] = useState(0);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const isAdmin = user?.role === 'ADMIN';
  const name = tr(p);

  const loadReviews = () => api(`/products/${p.id}/reviews`).then(setRv).catch(() => {});
  useEffect(() => { loadReviews(); }, [p.id]);

  async function postReview(e) {
    e.preventDefault();
    if (!f.rating) return setErr(t('pickStars'));
    try {
      await api(`/products/${p.id}/reviews`, { method: 'POST', body: f });
      setF({ rating: 0, text: '', name: '' }); setErr(''); setFilter(0); setMsg(t('thanksReview'));
      loadReviews(); reload();
    } catch (x) { setErr(x.message); setMsg(''); }
  }
  async function delReview(id) { await api('/reviews/' + id, { method: 'DELETE' }); loadReviews(); reload(); }

  const specs = p.specs.split('\n').map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1)]).filter(a => a[0] && a[1]);
  const shown = filter ? rv.reviews.filter(r => r.rating === filter) : rv.reviews;
  return (
    <>
      {p.images.length > 0
        ? <div className="gal">{p.images.map((u, i) => <img key={u} src={u} alt={`${name} ${i + 1}`} />)}</div>
        : <div className="pic" style={{ background: 'linear-gradient(135deg,#3b2418,#8a5a36)' }}>DENAR</div>}
      <h3 style={{ marginTop: 12 }}><bdi>{name}</bdi></h3>
      {rv.count > 0 && (
        <a href="#avis" className="mut ratelink" onClick={e => { e.preventDefault(); document.getElementById('avis')?.scrollIntoView({ behavior: 'smooth' }); }}>
          <span className="rate">{stars(rv.average)}</span> {rv.average.toFixed(1)} · {t('nReviews', { n: rv.count })}
        </a>
      )}
      <p className="price" style={{ fontSize: 22, margin: 0 }}><bdi>{money(p.price)}</bdi> <span className="mut">{t('ttc')}</span></p>
      <p className={p.stock > 0 ? 'ok' : 'err'} style={{ margin: '4px 0 12px' }}>{p.stock > 0 ? t('inStock') : t('soldOutDot')}</p>

      {p.colors.length > 0 && <label>{t('color')}
        <select value={color} onChange={e => setColor(e.target.value)}>{p.colors.map(c => <option key={c}>{c}</option>)}</select></label>}
      {p.nicotine.length > 0 && <label>{t('nicotine')}
        <select value={nic} onChange={e => setNic(e.target.value)}>{p.nicotine.map(c => <option key={c}>{c}</option>)}</select></label>}
      <label>{t('quantity')}
        <input type="number" min="1" max={Math.max(1, p.stock)} value={qty} onChange={e => setQty(Math.max(1, +e.target.value || 1))} /></label>
      <button className="btn" style={{ width: '100%' }} disabled={p.stock < 1}
        onClick={() => onAdd({ productId: p.id, color: color || null, nicotine: nic || null, q: Math.min(p.stock, qty) })}>
        {t('addToCart')} · <bdi>{money(p.price)}</bdi>
      </button>

      <h4>{t('description')}</h4>
      <p className="mut" dir="auto">{tr(p, 'description')}</p>
      {specs.length > 0 && <>
        <h4>{t('specs')}</h4>
        {specs.map(([k, v]) => <div className="row" key={k}><span className="g mut">{k}</span><span>{v.trim()}</span></div>)}
      </>}
      {p.category === 'Puffs' && <p className="warn">{t('nicWarn')}</p>}

      <h4 id="avis">{t('reviews')}</h4>
      {rv.count > 0 ? (
        <div className="rsum">
          <div className="avg">
            <b>{rv.average.toFixed(1)}</b>
            <span className="rate">{stars(rv.average)}</span>
            <span className="mut">{t('outOf5')} · {t('nReviews', { n: rv.count })}</span>
          </div>
          <div className="dist">
            {[5, 4, 3, 2, 1].map(k => {
              const c = rv.reviews.filter(r => r.rating === k).length;
              return (
                <button key={k} type="button" className={filter === k ? 'on' : ''} aria-pressed={filter === k}
                  aria-label={`${t('starN', { n: k })} : ${c}`} onClick={() => setFilter(filter === k ? 0 : k)}>
                  <span dir="ltr">{k} ★</span>
                  <i><span style={{ width: `${Math.round((c / rv.count) * 100)}%` }} /></i>
                  <span className="mut">{c}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : <p className="mut">{t('noReviews')}</p>}
      {filter > 0 && <button type="button" className="linkbtn" onClick={() => setFilter(0)}>{t('showAll')}</button>}

      {shown.map(r => (
        <div className="row" style={{ alignItems: 'flex-start' }} key={r.id}>
          <span className="g"><span className="rate">{stars(r.rating)}</span> <b><bdi>{r.name}</bdi></b>{' '}
            <span className="mut"><bdi>{date(r.date)}</bdi></span><br /><span dir="auto">{r.text}</span></span>
          {isAdmin && <button className="btn del" onClick={() => delReview(r.id)}>{t('delete')}</button>}
        </div>
      ))}

      <form onSubmit={postReview} style={{ marginTop: 14 }}>
        <label>{t('yourRating')}</label>
        <StarInput value={f.rating} onChange={k => { setF({ ...f, rating: k }); setErr(''); }} />
        {!user && <label>{t('yourName')}<input required maxLength="40" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>}
        <label>{t('yourReview')}<textarea required rows="3" maxLength="500" dir="auto" value={f.text} onChange={e => setF({ ...f, text: e.target.value })} /></label>
        <p className="err">{err}</p>
        {msg && <p className="ok">{msg}</p>}
        <button className="btn alt" style={{ width: '100%' }}>{t('publish')}</button>
      </form>
    </>
  );
}
