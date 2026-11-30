'use client';
import { useEffect, useState } from 'react';
import { api, money, ST } from '@/lib/api';

export default function AdminView({ products, cats, cur, reload }) {
  const [tab, setTab] = useState('p');
  const tabs = [['p', 'Produits'], ['o', 'Commandes'], ['m', 'Paiement'], ['c', 'Catégories']];
  return (
    <>
      <h3>Admin</h3>
      <div className="tabs">
        {tabs.map(([k, l]) => <button key={k} className={'btn ' + (tab === k ? '' : 'alt')} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === 'p' && <Products products={products} cats={cats} cur={cur} reload={reload} />}
      {tab === 'o' && <Orders reload={reload} />}
      {tab === 'm' && <Payments />}
      {tab === 'c' && <Categories cats={cats} reload={reload} />}
    </>
  );
}

const EMPTY = { category: '', name: '', description: '', price: '', stock: '10', colors: '', nicotine: '', specs: '' };

function Products({ products, cats, cur, reload }) {
  const [f, setF] = useState(EMPTY);
  const [id, setId] = useState(0);
  const [files, setFiles] = useState([]);
  const [fk, setFk] = useState(0);
  const [sure, setSure] = useState(0);
  const [err, setErr] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });

  function edit(p) {
    setId(p.id); setFiles([]); setFk(fk + 1);
    setF({ category: p.category || '', name: p.name, description: p.description, price: String(p.price), stock: String(p.stock),
      colors: p.colors.join(', '), nicotine: p.nicotine.join(', '), specs: p.specs });
  }
  async function save(e) {
    e.preventDefault();
    try {
      let images = id ? products.find(p => p.id === id).images : [];
      if (files.length) {
        const fd = new FormData();
        files.slice(0, 3).forEach(x => fd.append('images', x));
        images = (await api('/upload', { method: 'POST', form: fd })).urls;
      }
      await api(id ? '/products/' + id : '/products', { method: id ? 'PUT' : 'POST', body: { ...f, category: f.category || cur, images } });
      setF(EMPTY); setId(0); setFiles([]); setFk(fk + 1); setErr(''); reload();
    } catch (x) { setErr(x.message); }
  }
  async function del(p) {
    if (sure !== p.id) return setSure(p.id);
    await api('/products/' + p.id, { method: 'DELETE' }); setSure(0); reload();
  }

  return (
    <>
      <h4>{id ? 'Modifier le produit' : 'Ajouter un produit'}</h4>
      <form onSubmit={save}>
        <label>Catégorie
          <select value={f.category || cur} onChange={set('category')}>{cats.map(c => <option key={c.id}>{c.name}</option>)}</select></label>
        <label>Nom<input required value={f.name} onChange={set('name')} /></label>
        <label>Description<textarea rows="2" value={f.description} onChange={set('description')} /></label>
        <label>Prix (DT)<input required type="number" step="0.001" min="0" value={f.price} onChange={set('price')} /></label>
        <label>Stock<input required type="number" min="0" value={f.stock} onChange={set('stock')} /></label>
        <label>Couleurs (séparées par des virgules)<input value={f.colors} onChange={set('colors')} /></label>
        <label>Taux de nicotine (ex : 0mg, 20mg)<input value={f.nicotine} onChange={set('nicotine')} /></label>
        <label>Fiche technique (une ligne par info, ex : Batterie: 950 mAh)<textarea rows="3" value={f.specs} onChange={set('specs')} /></label>
        <label>Photos (jusqu’à 3{id ? ', laisser vide pour garder les actuelles' : ''})
          <input key={fk} type="file" accept="image/*" multiple onChange={e => setFiles([...e.target.files])} /></label>
        <p className="err">{err}</p>
        <button className="btn" style={{ width: '100%' }}>{id ? 'Enregistrer' : 'Ajouter le produit'}</button>
        {id > 0 && <button type="button" className="btn alt" style={{ width: '100%', marginTop: 8 }} onClick={() => { setId(0); setF(EMPTY); }}>Annuler</button>}
      </form>
      <h4>Produits</h4>
      {products.map(p => (
        <div className="row" key={p.id}>
          <span className="g">{p.name}<br /><span className="mut">{p.category} · {money(p.price)} · stock {p.stock}</span></span>
          <button className="btn alt" onClick={() => edit(p)}>Modifier</button>
          <button className="btn del" onClick={() => del(p)}>{sure === p.id ? 'Confirmer ?' : 'Supprimer'}</button>
        </div>
      ))}
    </>
  );
}

function Orders({ reload }) {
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
  return (
    <>
      {stats && <p className="mut">{stats.orders} commandes · {stats.pending} en attente · {stats.customers} clients · chiffre d’affaires {money(stats.revenue)}</p>}
      <p className="err">{err}</p>
      {orders.map(o => (
        <div className="row" key={o.id}>
          <span className="g">n°{o.id} · {o.customerName} · {o.phone}<br />
            <span className="mut">{o.address}<br />
              {o.items.map(i => `${i.name}${i.color ? ' ' + i.color : ''}${i.nicotine ? ' ' + i.nicotine : ''} ×${i.quantity}`).join(', ')}</span></span>
          <span>{money(o.total)}<br /><span className="mut">{o.payment}</span></span>
          <select value={o.status} onChange={e => setStatus(o.id, e.target.value)} style={{ width: 'auto', margin: 0 }}>
            {Object.entries(ST).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
      ))}
      {orders.length === 0 && <p className="mut">Aucune commande.</p>}
    </>
  );
}

function Payments() {
  const [ms, setMs] = useState([]);
  const [msg, setMsg] = useState('');
  useEffect(() => { api('/payment-methods?all=1').then(setMs).catch(e => setMsg(e.message)); }, []);
  const edit = (code, patch) => setMs(ms.map(m => (m.code === code ? { ...m, ...patch } : m)));

  async function save(e) {
    e.preventDefault();
    try {
      const list = ms.some(m => m.enabled) ? ms : ms.map(m => (m.code === 'cod' ? { ...m, enabled: true } : m));
      for (const m of list) await api('/payment-methods', { method: 'PUT', body: m });
      setMs(list); setMsg('Enregistré.');
    } catch (x) { setMsg(x.message); }
  }
  return (
    <form onSubmit={save}>
      {ms.map(m => (
        <fieldset key={m.code}>
          <legend>{m.label}</legend>
          <label className="pm"><input type="checkbox" checked={m.enabled} onChange={e => edit(m.code, { enabled: e.target.checked })} /> Activer</label>
          <label>Instructions affichées au client
            <textarea rows="2" value={m.info} onChange={e => edit(m.code, { info: e.target.value })} /></label>
        </fieldset>
      ))}
      <p className="ok">{msg}</p>
      <button className="btn" style={{ width: '100%' }}>Enregistrer</button>
    </form>
  );
}

function Categories({ cats, reload }) {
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
        <label>Nouvelle catégorie<input required value={name} onChange={e => setName(e.target.value)} /></label>
        <p className="err">{err}</p>
        <button className="btn" style={{ width: '100%' }}>Ajouter</button>
      </form>
      {cats.map(c => (
        <div className="row" key={c.id}>
          <span className="g">{c.name}</span>
          <button className="btn del" onClick={() => del(c.id)}>Supprimer</button>
        </div>
      ))}
    </>
  );
}
