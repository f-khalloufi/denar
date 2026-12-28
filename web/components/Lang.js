'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { DICT, LANGS } from '@/lib/i18n';

const Ctx = createContext(null);

// Langue choisie : mémorisée dans le navigateur ; première visite = langue du navigateur, sinon français
export function LangProvider({ children }) {
  const [lang, setLang] = useState('fr');

  useEffect(() => {
    let l = null;
    try { l = localStorage.getItem('lang'); } catch {}
    if (!DICT[l]) l = (navigator.language || '').slice(0, 2);
    if (DICT[l] && l !== 'fr') setLang(l);
  }, []);

  const info = LANGS.find(x => x.code === lang);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = info.dir;
  }, [lang, info.dir]);

  const choose = l => { setLang(l); try { localStorage.setItem('lang', l); } catch {} };
  const t = (key, vars = {}) => String(DICT[lang][key] ?? DICT.fr[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  const money = n => `${Number(n).toFixed(3)} ${info.cur}`;
  const date = d => new Date(d).toLocaleDateString(info.locale, { day: 'numeric', month: 'short', year: 'numeric' });
  // Texte saisi dans l'admin : name_ar / name_en s'ils sont remplis, sinon le texte français
  const tr = (obj, field = 'name') => (lang !== 'fr' && obj?.[`${field}_${lang}`]) || obj?.[field] || '';
  // Catégories de départ traduites ; une catégorie ajoutée par l'admin garde son nom
  const cat = name => (DICT[lang][`cat.${name}`] ?? name);

  return <Ctx.Provider value={{ lang, setLang: choose, dir: info.dir, t, money, date, tr, cat, langs: LANGS }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
