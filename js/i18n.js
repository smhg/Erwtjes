// Texts in two languages.
import nl from './text/nl.js';
import hu from './text/hu.js';

const LANGS = { nl, hu };
let code = 'nl';
let cur = nl;

export const languages = Object.keys(LANGS);
export const lang = () => code;
export function setLang(c) {
  code = LANGS[c] ? c : 'nl';
  cur = LANGS[code];
  document.documentElement.lang = code;
}
export const guessLang = () => ((navigator.language || 'nl').toLowerCase().startsWith('hu') ? 'hu' : 'nl');

export function t(key, vars) {
  let s = cur[key] ?? nl[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return s;
}
const pair = (table, id) => (cur[table] && cur[table][id]) || nl[table][id] || [id, ''];
export const peaName = (v) => (v === 'wonder' ? t('wonder') : pair('peas', v)[0]);
export const peaText = (v) => pair('peas', v)[1];
export const catName = (id) => pair('cats', id)[0];
export const catText = (id) => pair('cats', id)[1];
export const critName = (id) => pair('critters', id)[0];
export const critText = (id) => pair('critters', id)[1];
export const stickerName = (id) => pair('stickers', id)[0];
export const stickerText = (id) => pair('stickers', id)[1];
export const decorName = (id) => (cur.decor && cur.decor[id]) || nl.decor[id] || id;
export const areaName = (id) => t('area_' + id);
