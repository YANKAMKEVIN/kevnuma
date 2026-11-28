import { describe, expect, it } from 'vitest';
import { fmt, normalize, parseFr, plural, sameAnswer, spoken } from '../format';
import { enLettres } from '../lettres';
import { createRng, sample } from '../rng';

describe('écriture des nombres', () => {
  it.each([
    [0, '0'], [7, '7'], [1234, '1234'], [12345, '12 345'], [1_000_000, '1 000 000'], [3.5, '3,5'], [0.25, '0,25'], [-4, '−4'],
  ])('fmt(%d) = %s', (n, s) => expect(fmt(n)).toBe(s));

  it('fmt avec décimales fixes', () => {
    expect(fmt(3.5, 2)).toBe('3,50');
    expect(fmt(2, 1)).toBe('2,0');
  });

  it('corrige les erreurs de flottants', () => expect(fmt(0.1 + 0.2)).toBe('0,3'));

  it.each([
    ['12', 12], [' 07 ', 7], ['3,5', 3.5], ['3.5', 3.5], ['12 345', 12345], ['3,', 3], ['abc', null], ['', null], ['1,2,3', null], ['−2', -2],
  ])('parseFr(%j) = %j', (t, n) => expect(parseFr(t)).toBe(n));

  it('normalise et compare les réponses', () => {
    expect(normalize('007')).toBe('7');
    expect(sameAnswer('3,50', '3,5')).toBe(true);
    expect(sameAnswer('3.5', '3,5')).toBe(true);
    expect(sameAnswer('12345', '12 345')).toBe(true);
    expect(sameAnswer('<', '<')).toBe(true);
    expect(sameAnswer('3/4', '3 / 4')).toBe(true);
    expect(sameAnswer('35', '3,5')).toBe(false);
    expect(sameAnswer('', '0')).toBe(false);
  });

  it('prépare le texte pour la voix', () => {
    expect(spoken('7 × 8 = ?')).toBe('7 fois 8 égale combien');
    expect(spoken('3/4 + 1')).toBe('3 sur 4 plus 1');
    expect(spoken('12 345 − 5')).toBe('12345 moins 5');
    expect(spoken('20 ÷ 4')).toBe('20 divisé par 4');
    expect(spoken('Combien de coquillages ?')).toBe('Combien de coquillages ?');
    expect(spoken('3 + ? = 8')).toBe('3 plus combien égale 8');
    expect(spoken('Pour faire 100 ?')).toBe('Pour faire 100 ?');
    expect(spoken('? → 15')).toBe('combien → 15');
  });

  it('accorde au pluriel', () => {
    expect(plural(1, 'bille')).toBe('1 bille');
    expect(plural(3, 'bille')).toBe('3 billes');
    expect(plural(0, 'bille')).toBe('0 billes');
  });
});

describe('nombres en lettres (orthographe rectifiée)', () => {
  it.each([
    [0, 'zéro'], [1, 'un'], [16, 'seize'], [17, 'dix-sept'], [21, 'vingt-et-un'], [22, 'vingt-deux'],
    [70, 'soixante-dix'], [71, 'soixante-et-onze'], [72, 'soixante-douze'], [79, 'soixante-dix-neuf'],
    [80, 'quatre-vingts'], [81, 'quatre-vingt-un'], [90, 'quatre-vingt-dix'], [91, 'quatre-vingt-onze'], [99, 'quatre-vingt-dix-neuf'],
    [100, 'cent'], [101, 'cent-un'], [200, 'deux-cents'], [280, 'deux-cent-quatre-vingts'], [301, 'trois-cent-un'],
    [1000, 'mille'], [1001, 'mille-un'], [2000, 'deux-mille'], [80_000, 'quatre-vingt-mille'], [200_000, 'deux-cent-mille'],
    [1_000_000, 'un-million'], [2_500_000, 'deux-millions-cinq-cent-mille'], [12_345, 'douze-mille-trois-cent-quarante-cinq'],
  ])('%d → %s', (n, s) => expect(enLettres(n)).toBe(s));

  it('refuse les nombres hors limites', () => {
    expect(() => enLettres(-1)).toThrow(RangeError);
    expect(() => enLettres(1.5)).toThrow(RangeError);
    expect(() => enLettres(1e9)).toThrow(RangeError);
  });

  it('écrit tous les nombres jusqu’à 2 000 sans espace ni double tiret', () => {
    for (let n = 0; n <= 2000; n++) expect(enLettres(n)).toMatch(/^[a-zéè]+(-[a-zéè]+)*$/);
  });
});

describe('hasard reproductible', () => {
  it('même graine, même suite', () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 20; i++) expect(a.next()).toBe(b.next());
  });
  it('int reste dans les bornes et pick refuse une liste vide', () => {
    const r = createRng(1);
    for (let i = 0; i < 500; i++) {
      const v = r.int(7);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(7);
    }
    expect(() => r.pick([])).toThrow();
  });
  it('shuffle garde les éléments, sample tire sans doublon', () => {
    const r = createRng(3);
    expect(r.shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
    const s = sample(r, [1, 2, 3, 4, 5], 3);
    expect(new Set(s).size).toBe(3);
  });
});
