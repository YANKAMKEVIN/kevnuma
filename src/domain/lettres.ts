/**
 * Les nombres en lettres, en orthographe rectifiée (traits d'union partout),
 * celle que recommandent les programmes depuis 2016.
 */
const UNITES = [
  'zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf',
  'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf',
];
const DIZAINES = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];

function sous100(n: number): string {
  if (n < 20) return UNITES[n]!;
  const d = Math.floor(n / 10);
  const u = n % 10;
  if (d === 7 || d === 9) {
    const reste = 10 + u;
    const lien = d === 7 && u === 1 ? '-et-' : '-';
    return `${DIZAINES[d]}${lien}${UNITES[reste]}`;
  }
  if (u === 0) return d === 8 ? 'quatre-vingts' : DIZAINES[d]!;
  if (u === 1 && d !== 8) return `${DIZAINES[d]}-et-un`;
  return `${DIZAINES[d]}-${UNITES[u]}`;
}

function sous1000(n: number, final: boolean): string {
  const c = Math.floor(n / 100);
  const r = n % 100;
  const parts: string[] = [];
  if (c > 0) {
    if (c === 1) parts.push('cent');
    else parts.push(`${UNITES[c]}-cent${r === 0 && final ? 's' : ''}`);
  }
  if (r > 0 || c === 0) {
    let s = sous100(r);
    // « quatre-vingts » perd son s devant « mille ».
    if (!final && s === 'quatre-vingts') s = 'quatre-vingt';
    parts.push(s);
  }
  return parts.join('-');
}

/** Écrit un entier de 0 à 999 999 999 en lettres. */
export function enLettres(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999) throw new RangeError(`Nombre hors limites : ${n}`);
  if (n === 0) return 'zéro';
  const millions = Math.floor(n / 1_000_000);
  const milliers = Math.floor((n % 1_000_000) / 1000);
  const reste = n % 1000;
  const parts: string[] = [];
  if (millions > 0) parts.push(`${sous1000(millions, true)}-million${millions > 1 ? 's' : ''}`);
  if (milliers > 0) parts.push(milliers === 1 ? 'mille' : `${sous1000(milliers, false)}-mille`);
  if (reste > 0) parts.push(sous1000(reste, true));
  return parts.join('-');
}
