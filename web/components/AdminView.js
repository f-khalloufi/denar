'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useLang } from '@/components/Lang';

export const MAX_PHOTOS = 6;

export default function AdminView({ products, cats, cur, reload }) {
  const { t } = useLang();
  const [tab, setTab] = useState('p');
  return (
    <>
      <h3>{t('admin')}</h3>
      <div className="tabs">
        {['p', 'o', 'm', 'c'].map(k => <button key={k} className={'btn ' + (tab === k ? '' : 'alt')} onClick={() => setTab(k)}>{t('tab.' + k)}</button>)}
      </div>
      {tab === 'p' && <Products products={products} cats={cats} cur={cur} reload={reload} />}
      {tab === 'o' && <Orders reload={reload} />}
      {tab === 'm' && <Payments />}
      {tab === 'c' && <Categories cats={cats} reload={reload} />}
    </>
  );
}

// Photos du produit : ajout (clic ou glisser-déposer), ordre, photo principale, suppression
function Photos({ images, setImages }) {
  const { t, dir } = useLang();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [err, setErr] = useState('');
  const [prev, next] = dir === 'rtl' ? ['→', '←'] : ['←', '→'];

  async function upload(fileList) {
    const files = [...fileList].filter(f => f.type.startsWith('image/'));
    if (!files.length) return;
    const room = MAX_PHOTOS - images.length;
    if (room <= 0) return setErr(t('maxPhotos', { n: MAX_PHOTOS }));
    setBusy(true); setErr('');
    try {
      // Une photo par envoi : Vercel limite la taille de chaque requête (environ 4,5 Mo)
      for (const file of files.slice(0, room)) {
        const fd = new FormData();
        fd.append('images', file);
        const { urls } = await api('/upload', { method: 'POST', form: fd });
        setImages(list => [...list, ...urls].slice(0, MAX_PHOTOS));
      }
      if (files.length > room) setErr(t('maxPhotos', { n: MAX_PHOTOS }));
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  const move = (i, d) => setImages(list => {
    const a = [...list], j = i + d;
    if (j < 0 || j >= a.length) return list;
    [a[i], a[j]] = [a[j], a[i]];
    return a;
  });

  return (
    <div className="photos">
      <label>{t('photos', { n: MAX_PHOTOS })}</label>
      {images.length > 0 && (
        <div className="phgrid">
          {images.map((u, i) => (
            <div className="ph" key={u}>
              <img src={u} alt={`${i + 1}`} />
              {i === 0 && <span className="main">{t('main')}</span>}
              <div className="phbar">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t('moveEarlier')} title={t('moveEarlier')}>{prev}</button>
                {i > 0 && <button type="button" onClick={() => setImages(l => [l[i], ...l.filter((_, k) => k !== i)])} aria-label={t('makeMain')} title={t('makeMain')}>★</button>}
                <button type="button" onClick={() => setImages(l => l.filter((_, k) => k !== i))} aria-label={t('removePhoto')} title={t('removePhoto')}>✕</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} aria-label={t('moveLater')} title={t('moveLater')}>{next}</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {images.length < MAX_PHOTOS && (
        <div className={'drop' + (over ? ' over' : '')} role="button" tabIndex={0}
          onClick={() => input.current?.click()}
          onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), input.current?.click())}
          onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={e => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files); }}>
          {busy ? t('uploading') : t('dropPhotos')}
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={e => { upload(e.target.files); e.target.value = ''; }} />
        </div>
      )}
      <p className="err">{err}</p>
    </div>
  );
}

const EMPTY = { category: '', name: '', name_ar: '', name_en: '', description: '', description_ar: '', description_en: '',
  price: '', stock: '10', colors: '', nicotine: '', specs: '' };

function Products({ products, cats, cur, reload }) {
  const { t, money, tr, cat } = useLang();
  const [f, setF] = useState(EMPTY);
  const [id, setId] = useState(0);
  const [images, setImages] = useState([]);
  const [sure, setSure] = useState(0);
  const [err, setErr] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });

  function reset() { setF(EMPTY); setId(0); setImages([]); setErr(''); }
  function edit(p) {
    setId(p.id); setImages(p.images); setErr('');
    setF({ category: p.category || '', name: p.name, name_ar: p.name_ar || '', name_en: p.name_en || '',
      description: p.description, description_ar: p.description_ar || '', description_en: p.description_en || '',
      price: String(p.price), stock: String(p.stock), colors: p.colors.join(', '), nicotine: p.nicotine.join(', '), specs: p.specs });
    document.querySelector('.modal')?.scrollTo({ top: 0, behavior: 'smooth' });
  }
  async function save(e) {
    e.preventDefault();
    try {
      await api(id ? '/products/' + id : '/products', { method: id ? 'PUT' : 'POST', body: { ...f, category: f.category || cur, images } });
      reset(); reload();
    } catch (x) { setErr(x.message); }
  }
  async function del(p) {
    if (sure !== p.id) return setSure(p.id);
    await api('/products/' + p.id, { method: 'DELETE' }); setSure(0); reload();
  }

  return (
    <>
      <h4>{id ? t('editProduct') : t('addProduct')}</h4>
      <form onSubmit={save}>
        <label>{t('category')}
          <select value={f.category || cur} onChange={set('category')}>{cats.map(c => <option key={c.id} value={c.name}>{cat(c.name)}</option>)}</select></label>
        <label>{t('nameFr')}<input required value={f.name} onChange={set('name')} /></label>
        <label>{t('nameAr')}<input dir="rtl" value={f.name_ar} onChange={set('name_ar')} /></label>
        <label>{t('nameEn')}<input dir="ltr" value={f.name_en} onChange={set('name_en')} /></label>
        <label>{t('descFr')}<textarea rows="2" value={f.description} onChange={set('description')} /></label>
        <label>{t('descAr')}<textarea rows="2" dir="rtl" value={f.description_ar} onChange={set('description_ar')} /></label>
        <label>{t('descEn')}<textarea rows="2" dir="ltr" value={f.description_en} onChange={set('description_en')} /></label>
        <label>{t('priceDt')}<input required type="number" step="0.001" min="0" value={f.price} onChange={set('price')} /></label>
        <label>{t('stock')}<input required type="number" min="0" value={f.stock} onChange={set('stock')} /></label>
        <Photos images={images} setImages={setImages} />
        <label>{t('colorsField')}<input value={f.colors} onChange={set('colors')} /></label>
        <label>{t('nicotineField')}<input value={f.nicotine} onChange={set('nicotine')} /></label>
        <label>{t('specsField')}<textarea rows="3" value={f.specs} onChange={set('specs')} /></label>
        <p className="err">{err}</p>
        <button className="btn" style={{ width: '100%' }}>{id ? t('save') : t('addTheProduct')}</button>
        {id > 0 && <button type="button" className="btn alt" style={{ width: '100%', marginTop: 8 }} onClick={reset}>{t('cancel')}</button>}
      </form>
      <h4>{t('tab.p')}</h4>
      {products.map(p => (
        <div className="row" key={p.id}>
          {p.images[0] ? <img className="thumb" src={p.images[0]} alt="" /> : <span className="thumb" />}
          <span className="g"><bdi>{tr(p)}</bdi><br /><span className="mut">{cat(p.category)} · <bdi>{money(p.price)}</bdi> · {t('stockN', { n: p.stock })}</span></span>
          <button className="btn alt" onClick={() => edit(p)}>{t('edit')}</button>
          <button className="btn del" onClick={() => del(p)}>{sure === p.id ? t('confirmQ') : t('delete')}</button>
        </div>
      ))}
    </>
  );
}

function Orders({ reload }) {
  const { t, money, date } = useLang();
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [err, setErr] = useState('');
  const load = () => Promise.all([api('/orders'), api('/admin/stats')])
    .then(([o, s]) => { setOrders(o); setStats(s); }).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);

  async function setStatus(id, status) {
    try { await api('/orders/' + id, { method: 'PATCH', body: { status } }); setErr(''); reload(); }
    catch (e) { setErr(e.message); }
    load();
  }
  const payLabel = code => (t('pay.' + code) === 'pay.' + code ? code : t('pay.' + code));
  return (
    <>
      {stats && <p className="mut">{t('stats', { orders: stats.orders, pending: stats.pending, customers: stats.customers, revenue: money(stats.revenue) })}</p>}
      <p className="err">{err}</p>
      {orders.map(o => (
        <div className="row" key={o.id}>
          <span className="g">{t('orderNo', { id: o.id })} · {o.customerName} · <bdi>{o.phone}</bdi> · <span className="mut">{date(o.createdAt)}</span><br />
            <span className="mut">{o.address}<br />
              {o.items.map(i => `${i.name}${i.color ? ' ' + i.color : ''}${i.nicotine ? ' ' + i.nicotine : ''} ×${i.quantity}`).join(', ')}</span></span>
          <span><bdi>{money(o.total)}</bdi><br /><span className="mut">{payLabel(o.payment)}</span></span>
          <select value={o.status} onChange={e => setStatus(o.id, e.target.value)} style={{ width: 'auto', margin: 0 }}>
            {['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map(k => <option key={k} value={k}>{t('st.' + k)}</option>)}
          </select>
        </div>
      ))}
      {orders.length === 0 && <p className="mut">{t('noOrders')}</p>}
    </>
  );
}

function Payments() {
  const { t } = useLang();
  const [ms, setMs] = useState([]);
  const [msg, setMsg] = useState('');
  useEffect(() => { api('/payment-methods?all=1').then(setMs).catch(e => setMsg(e.message)); }, []);
  const edit = (code, patch) => setMs(ms.map(m => (m.code === code ? { ...m, ...patch } : m)));

  async function save(e) {
    e.preventDefault();
    try {
      const list = ms.some(m => m.enabled) ? ms : ms.map(m => (m.code === 'cod' ? { ...m, enabled: true } : m));
      for (const m of list) await api('/payment-methods', { method: 'PUT', body: m });
      setMs(list); setMsg(t('saved'));
    } catch (x) { setMsg(x.message); }
  }
  return (
    <form onSubmit={save}>
      {ms.map(m => (
        <fieldset key={m.code}>
          <legend>{t('pay.' + m.code) === 'pay.' + m.code ? m.label : t('pay.' + m.code)}</legend>
          <label className="pm"><input type="checkbox" checked={m.enabled} onChange={e => edit(m.code, { enabled: e.target.checked })} /> {t('enable')}</label>
          <label>{t('payInstructions')}
            <textarea rows="2" value={m.info} onChange={e => edit(m.code, { info: e.target.value })} /></label>
        </fieldset>
      ))}
      <p className="ok">{msg}</p>
      <button className="btn" style={{ width: '100%' }}>{t('save')}</button>
    </form>
  );
}

function Categories({ cats, reload }) {
  const { t, cat } = useLang();
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  async function add(e) {
    e.preventDefault();
    try { await api('/categories', { method: 'POST', body: { name } }); setName(''); setErr(''); reload(); }
    catch (x) { setErr(x.message); }
  }
  async function del(id) {
    try { await api('/categories/' + id, { method: 'DELETE' }); setErr(''); reload(); }
    catch (x) { setErr(x.message); }
  }
  return (
    <>
      <form onSubmit={add}>
        <label>{t('newCategory')}<input required value={name} onChange={e => setName(e.target.value)} /></label>
        <p className="err">{err}</p>
        <button className="btn" style={{ width: '100%' }}>{t('add')}</button>
      </form>
      {cats.map(c => (
        <div className="row" key={c.id}>
          <span className="g">{cat(c.name)}</span>
          <button className="btn del" onClick={() => del(c.id)}>{t('delete')}</button>
        </div>
      ))}
    </>
  );
}
