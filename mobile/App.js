import React, { useState, useEffect } from 'react';
import { View, Text as RNText, Image, FlatList, TouchableOpacity, TextInput as RNInput, ScrollView, Linking, StyleSheet, SafeAreaView, StatusBar, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

// EXPO_PUBLIC_API_URL peut remplacer cette adresse sans modifier le code :
// EXPO_PUBLIC_API_URL=https://denar.vercel.app npx expo start
const API = (process.env.EXPO_PUBLIC_API_URL || 'https://TON-SITE.vercel.app').replace(/\/$/, '');
const INK = '#000', RED = '#e8531f', LINE = '#2a2a2a', CARD = '#141414';
const ST = { PENDING: 'En attente', PAID: 'Payée', SHIPPED: 'Expédiée', DELIVERED: 'Livrée', CANCELLED: 'Annulée' };
const money = n => Number(n).toFixed(3) + ' DT';
const url = u => (u.startsWith('http') ? u : API + u);
const stars = n => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
const EMPTY = { category: '', name: '', description: '', price: '', stock: '10', colors: '', nicotine: '', specs: '', photos: [] };
let TOKEN = '';
const api = async (path, opt = {}) => {
  const fd = opt.body instanceof FormData;
  const r = await fetch(API + '/api' + path, { ...opt,
    headers: { ...(fd ? {} : { 'Content-Type': 'application/json' }), Authorization: 'Bearer ' + TOKEN },
    body: opt.body && !fd ? JSON.stringify(opt.body) : opt.body });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Erreur');
  return d;
};
const Text = ({ style, ...p }) => <RNText {...p} style={[{ color: '#f5f5f5' }, style]} />;
const In = p => <RNInput placeholderTextColor="#777" {...p} style={[s.in, p.style]} />;
const Btn = ({ t, onPress, alt, del, disabled }) => (
  <TouchableOpacity onPress={onPress} disabled={disabled} accessibilityRole="button"
    style={[s.btn, alt && s.alt, del && { backgroundColor: '#8a1c12', borderColor: '#8a1c12' }, disabled && { opacity: 0.4 }]}>
    <Text style={{ fontWeight: '600' }}>{t}</Text></TouchableOpacity>);
const Chips = ({ items, value, onPick }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
    {items.map(i => <TouchableOpacity key={i} onPress={() => onPick(i)} style={[s.chip, value === i && { backgroundColor: RED, borderColor: RED }]}><Text>{i}</Text></TouchableOpacity>)}
  </ScrollView>);

export default function App() {
  const [tab, setTab] = useState('shop'), [cats, setCats] = useState([]), [products, setProducts] = useState([]), [pays, setPays] = useState([]);
  const [cur, setCur] = useState(''), [q, setQ] = useState(''), [sel, setSel] = useState(null), [ch, setCh] = useState({ q: 1 });
  const [rv, setRv] = useState({ reviews: [], count: 0, average: 0 }), [rf, setRf] = useState({ rating: 5, text: '', name: '' });
  const [cart, setCart] = useState([]), [user, setUser] = useState(null), [orders, setOrders] = useState([]), [msg, setMsg] = useState('');
  const [f, setF] = useState({ name: '', email: '', password: '', phone: '', address: '', pay: 'cod', newPassword: '' }), [mode, setMode] = useState('l');
  const [atab, setAtab] = useState('p'), [aord, setAord] = useState([]), [pf, setPf] = useState(EMPTY), [editId, setEditId] = useState(0);
  const set = k => v => setF(o => ({ ...o, [k]: v })), setP = k => v => setPf(o => ({ ...o, [k]: v }));
  const admin = user?.role === 'ADMIN';

  const load = async () => { try {
    const [c, p, m] = await Promise.all([api('/categories'), api('/products'), api('/payment-methods')]);
    setCats(c); setProducts(p); setPays(m); setCur(x => (c.find(k => k.name === x) ? x : c[0]?.name || ''));
  } catch (e) { setMsg('Serveur injoignable (' + API + ') : ' + e.message); } };
  useEffect(() => { (async () => {
    TOKEN = (await AsyncStorage.getItem('token')) || '';
    setUser(JSON.parse((await AsyncStorage.getItem('user')) || 'null'));
    setCart(JSON.parse((await AsyncStorage.getItem('cart')) || '[]')); load();
  })(); }, []);
  useEffect(() => { AsyncStorage.setItem('cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { setMsg(''); if (tab === 'account' && user && !admin) api('/orders/mine').then(setOrders).catch(() => {});
    if (tab === 'admin' && admin && atab === 'o') api('/orders').then(setAord).catch(e => setMsg(e.message)); }, [tab, atab, user]);
  useEffect(() => { if (sel) { setCh({ q: 1, color: sel.colors[0], nic: sel.nicotine[0] }); setRf({ rating: 5, text: '', name: '' });
    api(`/products/${sel.id}/reviews`).then(setRv).catch(() => {}); } }, [sel]);

  const pickCat = async c => { if (c === 'Puffs' && !(await AsyncStorage.getItem('age18'))) {
    return Alert.alert('Je suis majeur', 'Ces produits contiennent de la nicotine. Avez-vous 18 ans ou plus ?', [
      { text: 'Non', style: 'cancel' }, { text: 'Oui, j’ai 18 ans', onPress: async () => { await AsyncStorage.setItem('age18', '1'); setCur(c); } }]); }
    setCur(c); };
  const addCart = () => { const p = sel, i = cart.find(x => x.productId === p.id && x.color === ch.color && x.nicotine === ch.nic);
    setCart(c => i ? c.map(x => x === i ? { ...x, q: Math.min(p.stock, x.q + ch.q) } : x) : [...c, { productId: p.id, color: ch.color, nicotine: ch.nic, q: Math.min(p.stock, ch.q) }]);
    setSel(null); setTab('cart'); };
  const qty = (i, d) => setCart(c => c.map((x, k) => k === i ? { ...x, q: x.q + d } : x).filter(x => x.q > 0));
  const total = cart.reduce((a, c) => a + (products.find(p => p.id === c.productId)?.price || 0) * c.q, 0);
  const order = async () => { try {
    const d = await api('/orders', { method: 'POST', body: { customerName: f.name || user?.name, phone: f.phone || user?.phone, address: f.address || user?.address, payment: f.pay,
      items: cart.map(c => ({ productId: c.productId, quantity: c.q, color: c.color, nicotine: c.nicotine })) } });
    setCart([]); load();
    if (d.payUrl) Linking.openURL(d.payUrl);
    else setMsg(`Commande n°${d.order.id} confirmée (${money(d.order.total)}). ${d.payment.label}. ${d.payment.info || ''}`);
  } catch (e) { setMsg(e.message); } };
  const postReview = async () => { try { await api(`/products/${sel.id}/reviews`, { method: 'POST', body: rf });
    setRv(await api(`/products/${sel.id}/reviews`)); setRf({ rating: 5, text: '', name: '' }); load(); } catch (e) { setMsg(e.message); } };

  const sess = async d => { TOKEN = d.token; setUser(d.user); await AsyncStorage.multiSet([['token', d.token], ['user', JSON.stringify(d.user)]]); };
  const auth = async () => { try { sess(await api('/auth/' + (mode === 'l' ? 'login' : 'register'), { method: 'POST', body: f })); setMsg(''); } catch (e) { setMsg(e.message); } };
  const logout = async () => { TOKEN = ''; setUser(null); setTab('shop'); await AsyncStorage.multiRemove(['token', 'user']); };
  const saveProfile = async () => { try { const body = { name: f.name || user.name, phone: f.phone ?? user.phone, address: f.address || user.address };
    if (f.newPassword) body.newPassword = f.newPassword;
    const u = await api('/me', { method: 'PUT', body }); setUser(u); await AsyncStorage.setItem('user', JSON.stringify(u)); setMsg('Profil enregistré.'); } catch (e) { setMsg(e.message); } };

  const pickPhotos = async () => { const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 3, quality: 0.7 });
    if (!r.canceled) setP('photos')(r.assets.slice(0, 3)); };
  const saveProduct = async () => { try {
    const body = { ...pf }; delete body.photos;
    if (pf.photos.length) { const fd = new FormData();
      pf.photos.forEach((a, i) => fd.append('images', { uri: a.uri, name: `p${i}.jpg`, type: a.mimeType || 'image/jpeg' }));
      body.images = (await api('/upload', { method: 'POST', body: fd })).urls; }
    else body.images = editId ? products.find(p => p.id === editId).images : [];
    body.category = pf.category || cur;
    await api(editId ? '/products/' + editId : '/products', { method: editId ? 'PUT' : 'POST', body });
    setPf(EMPTY); setEditId(0); setMsg('Produit enregistré.'); load();
  } catch (e) { setMsg(e.message); } };
  const editProduct = p => { setEditId(p.id); setPf({ category: p.category || '', name: p.name, description: p.description, price: String(p.price), stock: String(p.stock),
    colors: p.colors.join(', '), nicotine: p.nicotine.join(', '), specs: p.specs, photos: [] }); };
  const delProduct = p => Alert.alert('Supprimer', p.name + ' ?', [{ text: 'Annuler', style: 'cancel' },
    { text: 'Supprimer', style: 'destructive', onPress: async () => { try { await api('/products/' + p.id, { method: 'DELETE' }); load(); } catch (e) { setMsg(e.message); } } }]);
  const setStatus = async (id, status) => { try { await api('/orders/' + id, { method: 'PATCH', body: { status } });
    setAord(await api('/orders')); load(); } catch (e) { setMsg(e.message); } };

  // ---------- écrans ----------
  const Shop = () => sel ? (
    <ScrollView contentContainerStyle={s.pad}>
      <Btn alt t="Retour" onPress={() => setSel(null)} />
      <ScrollView horizontal pagingEnabled>{(sel.images.length ? sel.images : [null]).map((u, i) =>
        u ? <Image key={i} source={{ uri: url(u) }} style={s.big} /> : <View key={i} style={[s.big, { backgroundColor: '#3b2418' }]} />)}</ScrollView>
      <Text style={s.h}>{sel.name}</Text><Text style={s.price}>{money(sel.price)} TTC</Text>
      <Text style={{ color: sel.stock > 0 ? '#3ecf8e' : '#ff7a6b', marginBottom: 8 }}>{sel.stock > 0 ? '● En stock' : '● Épuisé'}</Text>
      {sel.colors.length > 0 && <><Text style={s.mut}>Couleur</Text><Chips items={sel.colors} value={ch.color} onPick={v => setCh(o => ({ ...o, color: v }))} /></>}
      {sel.nicotine.length > 0 && <><Text style={s.mut}>Taux de nicotine</Text><Chips items={sel.nicotine} value={ch.nic} onPick={v => setCh(o => ({ ...o, nic: v }))} /></>}
      <View style={[s.row, { gap: 10 }]}><Btn alt t="−" onPress={() => setCh(o => ({ ...o, q: Math.max(1, o.q - 1) }))} /><Text>{ch.q}</Text>
        <Btn alt t="+" onPress={() => setCh(o => ({ ...o, q: Math.min(sel.stock, o.q + 1) }))} /></View>
      <Btn t={'Ajouter au panier · ' + money(sel.price)} disabled={sel.stock < 1} onPress={addCart} />
      <Text style={s.h2}>Description</Text><Text style={s.mut}>{sel.description}</Text>
      {sel.specs.split('\n').filter(l => l.includes(':')).map((l, i) => <View key={i} style={s.row}><Text style={[s.mut, { flex: 1 }]}>{l.split(':')[0]}</Text><Text>{l.slice(l.indexOf(':') + 1).trim()}</Text></View>)}
      {sel.category === 'Puffs' && <Text style={[s.mut, s.warn]}>⚠ Produit contenant de la nicotine, substance addictive. Interdit aux moins de 18 ans. Tenir hors de portée des enfants.</Text>}
      <Text style={s.h2}>Avis clients{rv.count ? ` · ${rv.average}/5 (${rv.count})` : ''}</Text>
      {rv.reviews.map(r => <View key={r.id} style={s.row}><Text style={{ flex: 1 }}><Text style={{ fontWeight: '700' }}>{r.name}</Text> <Text style={{ color: '#f5a623' }}>{stars(r.rating)}</Text>{'\n'}{r.text}</Text>
        {admin && <Btn del t="X" onPress={async () => { await api('/reviews/' + r.id, { method: 'DELETE' }); setRv(await api(`/products/${sel.id}/reviews`)); }} />}</View>)}
      {!rv.count && <Text style={s.mut}>Aucun avis pour le moment.</Text>}
      <Chips items={['5', '4', '3', '2', '1']} value={String(rf.rating)} onPick={v => setRf(o => ({ ...o, rating: +v }))} />
      {!user && <In placeholder="Votre nom" value={rf.name} onChangeText={v => setRf(o => ({ ...o, name: v }))} />}
      <In placeholder="Votre avis" multiline value={rf.text} onChangeText={v => setRf(o => ({ ...o, text: v }))} />
      {!!msg && <Text style={s.err}>{msg}</Text>}<Btn alt t="Publier mon avis" onPress={postReview} />
    </ScrollView>
  ) : (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 8 }}><In placeholder="Rechercher un produit" value={q} onChangeText={setQ} />
        <Chips items={cats.map(c => c.name)} value={cur} onPick={c => { setQ(''); pickCat(c); }} /></View>
      <FlatList data={products.filter(p => q ? p.name.toLowerCase().includes(q.toLowerCase()) : p.category === cur)} numColumns={2} onRefresh={load} refreshing={false}
        contentContainerStyle={{ padding: 6 }} ListEmptyComponent={<Text style={[s.mut, { padding: 10 }]}>{msg || 'Aucun produit.'}</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={s.card} onPress={() => setSel(item)}>
            {item.images[0] ? <Image source={{ uri: url(item.images[0]) }} style={s.img} /> : <View style={[s.img, { backgroundColor: '#3b2418' }]} />}
            <Text style={s.name}>{item.name}</Text><Text style={s.price}>{money(item.price)}</Text>
            {item.reviewCount > 0 && <Text style={{ color: '#f5a623', paddingHorizontal: 10, fontSize: 12 }}>{stars(item.rating)} ({item.reviewCount})</Text>}
            {item.stock < 1 && <Text style={[s.mut, { paddingHorizontal: 10 }]}>Épuisé</Text>}
          </TouchableOpacity>)} />
    </View>);
  const Cart = () => (
    <ScrollView contentContainerStyle={s.pad}><Text style={s.h}>Panier</Text>
      {!cart.length && <Text style={s.mut}>{msg || 'Votre panier est vide.'}</Text>}
      {cart.map((c, i) => { const p = products.find(x => x.id === c.productId); return p && (
        <View key={i} style={s.row}><Text style={{ flex: 1 }}>{p.name}{c.color ? ' - ' + c.color : ''}{c.nicotine ? ' - ' + c.nicotine : ''}{'\n'}<Text style={s.price}>{money(p.price)}</Text></Text>
          <Btn alt t="−" onPress={() => qty(i, -1)} /><Text style={{ marginHorizontal: 8 }}>{c.q}</Text><Btn alt t="+" onPress={() => qty(i, 1)} /></View>); })}
      {cart.length > 0 && <>
        <Text style={s.h}>Total : {money(total)}</Text>
        <In placeholder="Nom complet" defaultValue={user?.name} onChangeText={set('name')} />
        <In placeholder="Téléphone" keyboardType="phone-pad" defaultValue={user?.phone || ''} onChangeText={set('phone')} />
        <In placeholder="Adresse de livraison" defaultValue={user?.address || ''} onChangeText={set('address')} />
        <Text style={s.mut}>Mode de paiement</Text><Chips items={pays.map(m => m.label)} value={pays.find(m => m.code === f.pay)?.label} onPick={l => set('pay')(pays.find(m => m.label === l).code)} />
        {!!msg && <Text style={s.err}>{msg}</Text>}<Btn t="Confirmer la commande" onPress={order} /></>}
      {!cart.length && !!msg && null}
    </ScrollView>);
  const Account = () => !user ? (
    <ScrollView contentContainerStyle={s.pad}><Text style={s.h}>{mode === 'l' ? 'Connexion' : 'Créer un compte'}</Text>
      {mode === 'r' && <><In placeholder="Nom complet" onChangeText={set('name')} /><In placeholder="Téléphone" keyboardType="phone-pad" onChangeText={set('phone')} /></>}
      <In placeholder="Email" autoCapitalize="none" keyboardType="email-address" onChangeText={set('email')} />
      <In placeholder="Mot de passe" secureTextEntry onChangeText={set('password')} />
      {!!msg && <Text style={s.err}>{msg}</Text>}<Btn t={mode === 'l' ? 'Se connecter' : 'Créer mon compte'} onPress={auth} />
      <View style={{ height: 8 }} /><Btn alt t={mode === 'l' ? 'Pas de compte ? Créer un compte' : 'Déjà un compte ? Se connecter'} onPress={() => { setMode(mode === 'l' ? 'r' : 'l'); setMsg(''); }} />
    </ScrollView>) : (
    <ScrollView contentContainerStyle={s.pad}><Text style={s.h}>{admin ? 'Profil administrateur' : 'Mon profil'}</Text><Text style={s.mut}>{user.email}</Text>
      <In placeholder="Nom" defaultValue={user.name} onChangeText={set('name')} />
      <In placeholder="Téléphone" keyboardType="phone-pad" defaultValue={user.phone || ''} onChangeText={set('phone')} />
      {!admin && <In placeholder="Adresse de livraison" defaultValue={user.address || ''} onChangeText={set('address')} />}
      <In placeholder="Nouveau mot de passe (facultatif)" secureTextEntry onChangeText={set('newPassword')} />
      {!!msg && <Text style={s.err}>{msg}</Text>}<Btn t="Enregistrer" onPress={saveProfile} />
      {!admin && <><Text style={s.h2}>Mes commandes</Text>{orders.map(o => <View key={o.id} style={s.row}><Text style={{ flex: 1 }}>n°{o.id} · {new Date(o.createdAt).toLocaleDateString('fr-FR')}</Text><Text>{money(o.total)} · {ST[o.status]}</Text></View>)}
        {!orders.length && <Text style={s.mut}>Aucune commande.</Text>}</>}
      <View style={{ height: 14 }} /><Btn alt t="Se déconnecter" onPress={logout} />
    </ScrollView>);
  const Admin = () => (
    <ScrollView contentContainerStyle={s.pad}>
      <Chips items={['Produits', 'Commandes']} value={atab === 'p' ? 'Produits' : 'Commandes'} onPick={v => { setAtab(v === 'Produits' ? 'p' : 'o'); setMsg(''); }} />
      {!!msg && <Text style={s.err}>{msg}</Text>}
      {atab === 'o' ? <>{aord.map(o => (
        <View key={o.id} style={{ borderBottomWidth: 1, borderColor: LINE, paddingVertical: 10 }}>
          <Text style={{ fontWeight: '700' }}>n°{o.id} · {o.customerName} · {o.phone}</Text><Text style={s.mut}>{o.address}</Text>
          <Text style={s.mut}>{o.items.map(i => `${i.name}${i.color ? ' ' + i.color : ''}${i.nicotine ? ' ' + i.nicotine : ''} ×${i.quantity}`).join(', ')}</Text>
          <Text>{money(o.total)} · {o.payment}</Text>
          <Chips items={Object.values(ST)} value={ST[o.status]} onPick={l => setStatus(o.id, Object.keys(ST).find(k => ST[k] === l))} /></View>))}
        {!aord.length && <Text style={s.mut}>Aucune commande.</Text>}</> : <>
        <Text style={s.h2}>{editId ? 'Modifier le produit' : 'Ajouter un produit'}</Text>
        <Chips items={cats.map(c => c.name)} value={pf.category || cur} onPick={setP('category')} />
        <In placeholder="Nom" value={pf.name} onChangeText={setP('name')} /><In placeholder="Description" multiline value={pf.description} onChangeText={setP('description')} />
        <In placeholder="Prix (DT)" keyboardType="decimal-pad" value={pf.price} onChangeText={setP('price')} />
        <In placeholder="Stock" keyboardType="number-pad" value={pf.stock} onChangeText={setP('stock')} />
        <In placeholder="Couleurs (Marron, Noir)" value={pf.colors} onChangeText={setP('colors')} />
        <In placeholder="Taux de nicotine (0mg, 20mg)" value={pf.nicotine} onChangeText={setP('nicotine')} />
        <In placeholder={'Fiche technique (une ligne par info)\nBatterie: 950 mAh'} multiline value={pf.specs} onChangeText={setP('specs')} />
        <Btn alt t={pf.photos.length ? pf.photos.length + ' photo(s) choisie(s)' : 'Choisir les photos (3 max)'} onPress={pickPhotos} />
        <View style={{ height: 8 }} /><Btn t={editId ? 'Enregistrer' : 'Ajouter le produit'} onPress={saveProduct} />
        {!!editId && <><View style={{ height: 8 }} /><Btn alt t="Annuler" onPress={() => { setEditId(0); setPf(EMPTY); }} /></>}
        <Text style={s.h2}>Produits</Text>
        {products.map(p => <View key={p.id} style={s.row}><Text style={{ flex: 1 }}>{p.name}{'\n'}<Text style={s.mut}>{p.category} · {money(p.price)} · stock {p.stock}</Text></Text>
          <Btn alt t="Modifier" onPress={() => editProduct(p)} /><View style={{ width: 6 }} /><Btn del t="X" onPress={() => delProduct(p)} /></View>)}</>}
      <Text style={[s.mut, { marginTop: 16 }]}>Paiements et catégories : à gérer depuis le site web (panneau admin).</Text>
    </ScrollView>);

  const tabs = [['shop', 'Boutique'], ['cart', 'Panier (' + cart.reduce((a, i) => a + i.q, 0) + ')'], ['account', user ? user.name.split(' ')[0] : 'Compte'], ...(admin ? [['admin', 'Admin']] : [])];
  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={INK} />
      <View style={s.logoRow}>
        <Image source={require('./assets/logo-icon.png')} style={s.logoImg} resizeMode="contain" accessibilityLabel="Denar" />
        <Text style={s.logo}>DENAR</Text>
      </View>
      <View style={{ flex: 1 }}>{{ shop: Shop, cart: Cart, account: Account, admin: Admin }[tab]()}</View>
      <View style={s.tabs}>{tabs.map(([k, l]) => (
        <TouchableOpacity key={k} style={s.tab} onPress={() => { setTab(k); setSel(null); setMsg(''); }}>
          <Text style={[s.tabT, tab === k && { color: '#fff', fontWeight: '700' }]}>{l}</Text></TouchableOpacity>))}</View>
    </SafeAreaView>);
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' }, pad: { padding: 14, paddingBottom: 40 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: INK, padding: 14, paddingTop: 36 },
  logoImg: { width: 30, height: 45 },
  logo: { color: '#f5f5f5', fontSize: 22, letterSpacing: 4, fontWeight: '800' },
  h: { fontSize: 20, fontWeight: '700', marginVertical: 10 }, h2: { fontSize: 17, fontWeight: '700', marginTop: 18, marginBottom: 6 },
  mut: { color: '#a0a0a0' }, err: { color: '#ff7a6b', marginVertical: 8 }, warn: { borderWidth: 1, borderColor: LINE, borderRadius: 8, padding: 10, marginTop: 12, fontSize: 13 },
  card: { flex: 1, margin: 4, backgroundColor: CARD, borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: LINE, paddingBottom: 8 },
  img: { width: '100%', aspectRatio: 1 }, big: { width: 330, aspectRatio: 1, borderRadius: 10, marginVertical: 8, marginRight: 8 },
  name: { fontSize: 14, paddingHorizontal: 10, paddingTop: 8 }, price: { color: RED, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 2 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderColor: LINE },
  in: { borderWidth: 1, borderColor: LINE, backgroundColor: CARD, color: '#fff', borderRadius: 8, padding: 10, marginBottom: 10 },
  chip: { borderWidth: 1, borderColor: LINE, borderRadius: 99, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: CARD },
  btn: { backgroundColor: RED, borderRadius: 8, paddingVertical: 11, paddingHorizontal: 14, alignItems: 'center', borderWidth: 1, borderColor: RED },
  alt: { backgroundColor: 'transparent', borderColor: LINE },
  tabs: { flexDirection: 'row', backgroundColor: INK, borderTopWidth: 1, borderColor: LINE }, tab: { flex: 1, padding: 14, alignItems: 'center' }, tabT: { color: '#a89c92', fontSize: 12 },
});
