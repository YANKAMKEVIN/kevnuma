/**
 * Écriture des nombres à la française : espace fine insécable pour les
 * milliers, virgule décimale. Normalisation des réponses tapées par l'enfant.
 */
const FINE = ' ';

/** 12345 → « 12 345 » ; 3.5 → « 3,5 ». */
export function fmt(n: number, decimals?: number): string {
  const neg = n < 0;
  const abs = Math.abs(n);
  const fixed = decimals === undefined ? String(round(abs, 6)) : abs.toFixed(decimals);
  const [int = '0', dec] = fixed.split('.');
  const grouped = int.length > 4 ? int.replace(/\B(?=(\d{3})+(?!\d))/g, FINE) : int;
  return `${neg ? '−' : ''}${grouped}${dec ? `,${dec}` : ''}`;
}

/** Version pour la synthèse vocale : sans séparateur de milliers. */
export function spoken(text: string): string {
  return text
    .replace(/(\d)[\u202f\u00a0 ](?=\d{3})/g, '$1')
    .replace(/×/g, ' fois ')
    .replace(/÷/g, ' divisé par ')
    .replace(/−/g, ' moins ')
    .replace(/(^|[=+−×÷→(]\s?)\?/g, '$1 combien ')
    .replace(/\+/g, ' plus ')
    .replace(/=/g, ' égale ')
    .replace(/(\d+)\/(\d+)/g, '$1 sur $2')
    .replace(/\s+/g, ' ')
    .trim();
}

export function round(n: number, digits = 6): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

/** Nombre décimal écrit à la française (« 3,25 », « 1 200 ») ou null. */
export function parseFr(text: string): number | null {
  const t = text.replace(/[\s\u202f\u00a0]/g, '').replace('.', ',').replace('−', '-');
  if (!/^-?\d+(,\d*)?$/.test(t)) return null;
  return Number(t.replace(',', '.'));
}

/**
 * Forme canonique d'une réponse : les nombres sont comparés par valeur
 * (« 07 » = « 7 », « 3,50 » = « 3,5 »), le reste tel quel.
 */
export function normalize(answer: string): string {
  const trimmed = answer.trim();
  const n = parseFr(trimmed);
  return n === null ? trimmed.replace(/\s+/g, '') : fmt(n);
}

export function sameAnswer(given: string, expected: string): boolean {
  return normalize(given) === normalize(expected);
}

/** Pluriel simple : plural(3, 'bille') → « 3 billes ». */
export function plural(n: number, word: string, pluralWord = `${word}s`): string {
  return `${fmt(n)} ${n > 1 || n === 0 ? pluralWord : word}`;
}
