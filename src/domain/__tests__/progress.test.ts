import { describe, expect, it } from 'vitest';
import { newProfile, type Profile } from '../../save/schema';
import { START_STEP, STEPS } from '../curriculum';
import {
  addPractice, completeRevision, completeStep, currentStep, domaineStats, isDone, isUnlocked, minutesToday,
  needsRevision, revisionSkills, skillRows, streak, totalStars, unlockedSkills,
} from '../progress';
import type { ExerciseResult } from '../session';

const res = (skill: string, ok: number, n = 10): ExerciseResult[] =>
  Array.from({ length: n }, (_, i) => ({ skill, firstTry: i < ok, level: 0 }));

const kid = (classe: Profile['classe'] = 'CP'): Profile => newProfile('p1', 'Léa', 'poisson', classe, 100);

describe('progression dans l’archipel', () => {
  it('au départ (CP), seule l’étape 1 est ouverte', () => {
    const p = kid();
    expect(isUnlocked(p, 1)).toBe(true);
    expect(isUnlocked(p, 2)).toBe(false);
    expect(isUnlocked(p, 0)).toBe(false);
    expect(isUnlocked(p, 49)).toBe(false);
    expect(currentStep(p)).toBe(1);
  });

  it('réussir une étape ouvre la suivante et donne des étoiles', () => {
    const r = completeStep(kid(), 1, res('denombrer10', 10), 100, 180);
    expect(r.stars).toBe(3);
    expect(r.unlocked).toBe(2);
    expect(isDone(r.profile, 1)).toBe(true);
    expect(currentStep(r.profile)).toBe(2);
    expect(totalStars(r.profile)).toBe(3);
    expect(r.profile.mastery.denombrer10!.seen).toBe(10);
    expect(minutesToday(r.profile, 100)).toBe(3);
  });

  it('garde le meilleur score et compte les parties', () => {
    let p = completeStep(kid(), 1, res('denombrer10', 10), 100, 60).profile;
    const r = completeStep(p, 1, res('denombrer10', 2), 101, 60);
    p = r.profile;
    expect(r.stars).toBe(1);
    expect(r.previousStars).toBe(3);
    expect(r.unlocked).toBeNull();
    expect(p.steps['1']).toEqual({ bestStars: 3, times: 2, lastDay: 101 });
  });

  it('offre la créature une seule fois', () => {
    const p = kid('CP');
    const withSteps: Profile = { ...p, steps: { 1: { bestStars: 3, times: 1, lastDay: 1 }, 2: { bestStars: 3, times: 1, lastDay: 1 }, 3: { bestStars: 3, times: 1, lastDay: 1 } } };
    const r1 = completeStep(withSteps, 4, res('sous10', 8), 100, 60);
    expect(r1.creature).toBe('hippocampe');
    const r2 = completeStep(r1.profile, 4, res('sous10', 10), 101, 60);
    expect(r2.creature).toBeNull();
    expect(r2.profile.creatures).toEqual(['hippocampe']);
  });

  it('la classe ouvre directement les îles correspondantes', () => {
    const p = kid('CE2');
    expect(isUnlocked(p, START_STEP.CE2)).toBe(true);
    expect(isUnlocked(p, 3)).toBe(true);
    expect(isUnlocked(p, START_STEP.CE2 + 1)).toBe(false);
    expect(currentStep(p)).toBe(START_STEP.CE2);
  });

  it('quand tout est fini, l’étape courante est la dernière', () => {
    const steps: Record<string, { bestStars: 3; times: number; lastDay: number }> = {};
    for (const s of STEPS) steps[String(s.n)] = { bestStars: 3, times: 1, lastDay: 1 };
    expect(currentStep({ ...kid(), steps })).toBe(48);
  });

  it('un CM2 qui revient en arrière retrouve d’abord les étapes non faites', () => {
    const p = kid('CM2');
    const steps: Record<string, { bestStars: 2; times: number; lastDay: number }> = {};
    for (let n = 41; n <= 48; n++) steps[String(n)] = { bestStars: 2, times: 1, lastDay: 1 };
    expect(currentStep({ ...p, steps })).toBe(1);
  });

  it('révision : rien au début, puis les compétences travaillées', () => {
    let p = kid();
    expect(revisionSkills(p, 100)).toEqual([]);
    expect(needsRevision(p, 100)).toBe(false);
    p = completeStep(p, 1, res('denombrer10', 4), 100, 60).profile;
    p = completeStep(p, 2, res('complement10', 5), 100, 60).profile;
    expect(revisionSkills(p, 101)).toContain('denombrer10');
    expect(needsRevision(p, 101)).toBe(true);
    const before = p.mastery.denombrer10!.seen;
    p = completeRevision(p, res('denombrer10', 3, 3), 101, 120);
    expect(p.mastery.denombrer10!.seen).toBe(before + 3);
    expect(unlockedSkills(p)).toEqual(expect.arrayContaining(['denombrer10', 'complement10', 'add10']));
  });

  it('série de jours consécutifs', () => {
    let p = kid();
    expect(streak(p, 50)).toBe(0);
    p = addPractice(p, 48, 120);
    p = addPractice(p, 49, 90);
    expect(streak(p, 50)).toBe(2);
    p = addPractice(p, 50, 30);
    expect(streak(p, 50)).toBe(2);
    p = addPractice(p, 50, 40);
    expect(streak(p, 50)).toBe(3);
    expect(addPractice(p, 50, 0)).toBe(p);
  });

  it('bilans par domaine et par compétence', () => {
    const p = completeStep(kid(), 1, res('denombrer10', 10), 100, 60).profile;
    const stats = domaineStats(p);
    expect(stats.map((s) => s.id)).toEqual(['nombres', 'calcul', 'tables', 'problemes', 'fractions', 'decimaux']);
    const nombres = stats.find((s) => s.id === 'nombres')!;
    expect(nombres.vues).toBe(1);
    expect(nombres.score).toBeGreaterThan(0);
    expect(stats.find((s) => s.id === 'tables')!.vues).toBe(0);
    const rows = skillRows(p);
    expect(rows.find((r) => r.id === 'denombrer10')!.etat).not.toBe('nouveau');
    expect(rows.find((r) => r.id === 'add10')!.etat).toBe('nouveau');
  });
});
