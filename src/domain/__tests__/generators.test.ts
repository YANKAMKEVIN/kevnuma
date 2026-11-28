/**
 * Tests « par propriétés » de tous les générateurs : pour chaque compétence,
 * chaque niveau et 150 graines, l'exercice doit être cohérent et la réponse
 * juste (on recalcule l'expression affichée).
 */
import { describe, expect, it } from 'vitest';
import { normalize, parseFr } from '../format';
import { createRng } from '../rng';
import { SKILLS } from '../skills';
import { buildChoices, chooseMode } from '../session';
import type { Draft, Level } from '../types';

const LEVELS: readonly Level[] = [0, 1, 2];
const SEEDS = 150;

/** Évalue une expression affichée (« 7 + 3 », « 3/4 de 20 », « 25 % de 80 »). */
function evaluate(expr: string): number {
  const js = expr
    .replace(/(\d)[\u202f\u00a0 ](?=\d{3})/g, '$1')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/(\d+(?:\.\d+)?)\s*%\s*de/g, '($1/100)*')
    .replace(/(\d+)\/(\d+) de/g, '($1/$2)*')
    .replace(/→/g, '');
  if (!/^[\d\s.+\-*/()]+$/.test(js)) throw new Error(`Expression non évaluable : ${expr}`);
  return Function(`"use strict"; return (${js});`)() as number;
}

function checkExpression(d: Draft): void {
  if (!d.expression || !d.expression.includes('?')) return;
  const filled = d.expression.replace('?', d.answer);
  if (d.modes.includes('signe')) {
    const [l, r] = filled.split(/\s[<>=]\s/);
    const a = evaluate(l!);
    const b = evaluate(r!);
    const sign = a < b - 1e-9 ? '<' : a > b + 1e-9 ? '>' : '=';
    expect(sign, d.expression).toBe(d.answer);
    return;
  }
  if (filled.includes('→')) {
    const [l, r] = filled.split('→').map((x) => evaluate(x));
    expect(r! - l!, filled).toBe(1);
    return;
  }
  if (!filled.includes('=')) return;
  if (/\?/.test(filled)) return; // deux inconnues (? + ? = 2n) : pas recalculable ainsi
  const [l, r] = filled.split('=');
  expect(Math.abs(evaluate(l!) - evaluate(r!)), filled).toBeLessThan(1e-6);
}

describe.each(SKILLS.map((s) => [s.id, s] as const))('compétence %s', (_id, sk) => {
  it.each(LEVELS)('niveau %i : exercices cohérents', (level) => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const rng = createRng(seed * 7919 + level);
      const d = sk.gen(rng, level);
      expect(d.prompt.length).toBeGreaterThan(3);
      expect(d.answer.trim()).not.toBe('');
      expect(d.modes.length).toBeGreaterThan(0);
      expect(d.help.text.length).toBeGreaterThan(5);
      expect(d.prompt).not.toMatch(/undefined|NaN|Infinity/);
      expect(d.help.text).not.toMatch(/undefined|NaN|Infinity/);
      expect(d.expression ?? '').not.toMatch(/undefined|NaN|Infinity/);
      // Les réponses numériques sont positives et bien formées.
      const n = parseFr(d.answer);
      if (n !== null) expect(n).toBeGreaterThanOrEqual(0);
      // Aucun distracteur n'est (équivalent à) la bonne réponse.
      for (const x of d.distractors) expect(normalize(x)).not.toBe(normalize(d.answer));
      checkExpression(d);
      // Les choix proposés contiennent la réponse, sans doublon.
      const mode = chooseMode(d.modes, level, 'choix');
      const choices = buildChoices(rng, d, mode, level);
      if (mode !== 'clavier') {
        expect(choices.map(normalize)).toContain(normalize(d.answer));
        expect(new Set(choices.map(normalize)).size).toBe(choices.length);
        expect(choices.length).toBeGreaterThanOrEqual(mode === 'signe' ? 3 : 2);
      }
      // Les visuels restent dans des tailles affichables.
      const v = d.visual;
      if (v?.kind === 'objets') expect(v.groups.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(30);
      if (v?.kind === 'rangees') expect(v.rows * v.cols).toBeLessThanOrEqual(144);
      if (v?.kind === 'partage') expect(v.total).toBeLessThanOrEqual(40);
      if (v?.kind === 'cadre10') expect(v.filled + (v.added ?? 0)).toBeLessThanOrEqual(v.frames * 10);
      if (v?.kind === 'droite') {
        expect(v.target).toBeGreaterThanOrEqual(v.min);
        expect(v.target).toBeLessThanOrEqual(v.max);
      }
    }
  });

  it('assez de variété pour une séance', () => {
    const keys = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) keys.add(sk.gen(createRng(seed), 1).key);
    expect(keys.size).toBeGreaterThanOrEqual(8);
  });
});
