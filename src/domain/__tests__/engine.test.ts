import { describe, expect, it } from 'vitest';
import { CREATURES, ILES, START_STEP, STEPS, step, stepsOf } from '../curriculum';
import { answerDefi, DEFI_SETS, medal, startDefi } from '../defi';
import { dayNumber, EMPTY_STAT, etat, isDue, masteryScore, record, startLevel, toReview } from '../mastery';
import { answer, applyResults, buildChoices, chooseMode, next, score, startSession, starsFor, type Session } from '../session';
import { CLASSES, hasSkill, skill, SKILLS } from '../skills';
import { createRng } from '../rng';

describe('programme', () => {
  it('6 îles de 8 étapes, un trésor par île', () => {
    expect(ILES).toHaveLength(6);
    expect(STEPS).toHaveLength(48);
    for (const ile of ILES) {
      const steps = stepsOf(ile.n);
      expect(steps).toHaveLength(8);
      expect(steps.filter((s) => s.tresor)).toHaveLength(1);
      expect(steps[7]!.tresor).toBe(true);
    }
  });
  it('toutes les compétences des étapes existent et chaque compétence est utilisée', () => {
    const used = new Set(STEPS.flatMap((s) => s.skills));
    for (const id of used) expect(hasSkill(id), id).toBe(true);
    for (const sk of SKILLS) expect(used.has(sk.id), sk.id).toBe(true);
  });
  it('12 créatures distinctes, 2 par île', () => {
    expect(CREATURES).toHaveLength(12);
    expect(new Set(CREATURES).size).toBe(12);
  });
  it('numéros continus et étape de départ par classe', () => {
    STEPS.forEach((s, i) => expect(s.n).toBe(i + 1));
    expect(step(1).titre).toBe('Compter jusqu’à 10');
    expect(() => step(0)).toThrow();
    for (const c of CLASSES) expect(step(START_STEP[c]).tresor).toBe(false);
  });
  it('le trésor reprend les compétences de son île', () => {
    for (const ile of ILES) {
      const steps = stepsOf(ile.n);
      const tresor = steps[7]!;
      const others = new Set(steps.slice(0, 7).flatMap((s) => s.skills));
      for (const k of tresor.skills) expect(others.has(k)).toBe(true);
    }
  });
  it('identifiants de compétences uniques', () => {
    expect(new Set(SKILLS.map((s) => s.id)).size).toBe(SKILLS.length);
    expect(() => skill('inconnue')).toThrow();
  });
});

describe('maîtrise (boîtes de Leitner)', () => {
  it('monte sur une réussite, descend sur une erreur', () => {
    let m = record({}, 'add10', true, 10);
    expect(m.add10!.box).toBe(1);
    m = record(m, 'add10', true, 11);
    m = record(m, 'add10', true, 12);
    expect(m.add10!.box).toBe(3);
    m = record(m, 'add10', false, 13);
    expect(m.add10!).toEqual({ box: 2, seen: 4, correct: 3, lastDay: 13 });
  });
  it('ne dépasse pas la boîte 2 en une seule journée', () => {
    let m = {};
    for (let i = 0; i < 10; i++) m = record(m, 'add10', true, 5);
    expect((m as Record<string, { box: number }>).add10!.box).toBe(2);
  });
  it('ne descend jamais sous 1 une fois vue', () => {
    let m = record({}, 'x', false, 1);
    m = record(m, 'x', false, 1);
    expect(m.x!.box).toBe(1);
  });
  it('révisions espacées', () => {
    expect(isDue(EMPTY_STAT, 100)).toBe(false);
    expect(isDue({ box: 3, seen: 5, correct: 4, lastDay: 100 }, 102)).toBe(false);
    expect(isDue({ box: 3, seen: 5, correct: 4, lastDay: 100 }, 103)).toBe(true);
  });
  it('score, niveau de départ et état', () => {
    expect(masteryScore(EMPTY_STAT)).toBe(0);
    expect(masteryScore({ box: 5, seen: 10, correct: 10, lastDay: 0 })).toBe(1);
    expect(startLevel({ box: 0, seen: 0, correct: 0, lastDay: 0 })).toBe(0);
    expect(startLevel({ box: 2, seen: 3, correct: 3, lastDay: 0 })).toBe(1);
    expect(startLevel({ box: 4, seen: 8, correct: 7, lastDay: 0 })).toBe(2);
    expect(etat(EMPTY_STAT)).toBe('nouveau');
    expect(etat({ box: 1, seen: 6, correct: 1, lastDay: 0 })).toBe('fragile');
    expect(etat({ box: 5, seen: 10, correct: 9, lastDay: 0 })).toBe('acquis');
    expect(etat({ box: 2, seen: 5, correct: 4, lastDay: 0 })).toBe('en-cours');
  });
  it('toReview met les compétences fragiles et dues en premier', () => {
    const m = {
      a: { box: 5, seen: 10, correct: 10, lastDay: 99 },
      b: { box: 1, seen: 5, correct: 1, lastDay: 99 },
      c: { box: 3, seen: 5, correct: 4, lastDay: 90 },
    };
    expect(toReview(m, ['a', 'b', 'c', 'd'], 100, 2)).toEqual(['b', 'c']);
    expect(toReview({}, ['a'], 100, 3)).toEqual([]);
  });
  it('dayNumber compte en jours locaux', () => {
    expect(dayNumber(new Date(2026, 0, 2, 0, 1)) - dayNumber(new Date(2026, 0, 1, 23, 59))).toBe(1);
  });
});

function play(s: Session, policy: (i: number) => 'juste' | 'faux' | 'faux2'): Session {
  let cur = s;
  let i = 0;
  while (!cur.finished) {
    const p = policy(i++);
    if (p === 'juste') cur = answer(cur, cur.current.answer).session;
    else {
      cur = answer(cur, 'mauvaise').session;
      cur = p === 'faux' ? answer(cur, cur.current.answer).session : answer(cur, 'encore-faux').session;
    }
    cur = next(cur);
    if (i > 200) throw new Error('boucle');
  }
  return cur;
}

describe('séance adaptative', () => {
  const cfg = { skills: ['add10', 'sous10'], length: 10, seed: 7, input: 'auto' as const };

  it('va jusqu’au bout avec le bon nombre d’exercices', () => {
    const s = play(startSession(cfg, {}), () => 'juste');
    expect(s.results).toHaveLength(10);
    expect(score(s.results)).toBe(10);
    expect(starsFor(s.results)).toBe(3);
  });

  it('alterne les compétences', () => {
    const s = play(startSession(cfg, {}), () => 'juste');
    expect(new Set(s.results.map((r) => r.skill))).toEqual(new Set(['add10', 'sous10']));
  });

  it('monte en difficulté après des réussites', () => {
    const s = play(startSession({ ...cfg, skills: ['add10'] }, {}), () => 'juste');
    expect(s.results[0]!.level).toBe(0);
    expect(s.results.at(-1)!.level).toBe(2);
  });

  it('redescend et remédie après une erreur', () => {
    const start = startSession({ ...cfg, skills: ['add10', 'sous10'] }, { add10: { box: 4, seen: 8, correct: 8, lastDay: 1 }, sous10: { box: 4, seen: 8, correct: 8, lastDay: 1 } });
    expect(start.current.level).toBe(2);
    let s = answer(start, 'faux').session;
    const r = answer(s, 'faux');
    expect(r.outcome).toBe('corrige');
    s = next(r.session);
    expect(s.current.skill).toBe(start.current.skill);
    expect(s.current.level).toBe(1);
  });

  it('deux essais, puis correction', () => {
    const s = startSession(cfg, {});
    const r1 = answer(s, 'xx');
    expect(r1.outcome).toBe('reessaie');
    expect(r1.session.tried).toEqual(['xx']);
    expect(answer(r1.session, r1.session.current.answer).outcome).toBe('juste');
    expect(answer(r1.session, 'yy').outcome).toBe('corrige');
  });

  it('une réussite au 2e essai ne compte pas comme du premier coup', () => {
    const s = play(startSession(cfg, {}), (i) => (i % 2 ? 'faux' : 'juste'));
    expect(score(s.results)).toBe(5);
    expect(starsFor(s.results)).toBe(1);
  });

  it('étoiles selon la réussite', () => {
    const mk = (ok: number, n = 10) => Array.from({ length: n }, (_, i) => ({ skill: 'a', firstTry: i < ok, level: 0 as const }));
    expect(starsFor(mk(9))).toBe(3);
    expect(starsFor(mk(7))).toBe(2);
    expect(starsFor(mk(6))).toBe(1);
    expect(starsFor([])).toBe(1);
  });

  it('pas deux fois le même exercice dans une séance', () => {
    const s = play(startSession({ ...cfg, skills: ['tables2510'], length: 12 }, {}), () => 'juste');
    expect(new Set(s.usedKeys).size).toBe(s.usedKeys.length);
  });

  it('respecte le niveau minimal des trésors', () => {
    const s = play(startSession({ ...cfg, minLevel: 1 }, {}), () => 'faux2');
    expect(s.results.every((r) => r.level >= 1)).toBe(true);
  });

  it('applique les résultats à la maîtrise', () => {
    const m = applyResults({}, [{ skill: 'add10', firstTry: true, level: 0 }, { skill: 'add10', firstTry: false, level: 0 }], 3);
    expect(m.add10!.seen).toBe(2);
    expect(m.add10!.correct).toBe(1);
  });

  it('est déterministe pour une graine donnée', () => {
    const a = startSession(cfg, {});
    const b = startSession(cfg, {});
    expect(a.current.expression).toBe(b.current.expression);
    expect(a.current.choices).toEqual(b.current.choices);
  });

  it('refuse une séance vide et ignore les réponses après la fin', () => {
    expect(() => startSession({ ...cfg, skills: [] }, {})).toThrow();
    const s = play(startSession(cfg, {}), () => 'juste');
    expect(answer(s, '1').session).toBe(s);
  });

  it('choix du mode de réponse', () => {
    expect(chooseMode(['signe'], 0, 'clavier')).toBe('signe');
    expect(chooseMode(['choix', 'clavier'], 0, 'auto')).toBe('choix');
    expect(chooseMode(['choix', 'clavier'], 2, 'auto')).toBe('clavier');
    expect(chooseMode(['choix', 'clavier'], 0, 'clavier')).toBe('clavier');
    expect(chooseMode(['choix'], 2, 'clavier')).toBe('choix');
    expect(chooseMode(['clavier', 'choix'], 0, 'choix')).toBe('choix');
  });

  it('3 choix au niveau 0, 4 ensuite', () => {
    const d = { prompt: 'p', answer: '5', distractors: ['4', '6', '7', '8'], modes: ['choix' as const], help: { text: 'aide' }, key: 'k' };
    expect(buildChoices(createRng(1), d, 'choix', 0)).toHaveLength(3);
    expect(buildChoices(createRng(1), d, 'choix', 1)).toHaveLength(4);
    expect(buildChoices(createRng(1), d, 'clavier', 1)).toEqual([]);
    expect(buildChoices(createRng(1), d, 'signe', 1)).toEqual(['<', '=', '>']);
  });
});

describe('défi des tables', () => {
  it('compte les bonnes réponses et garde les erreurs', () => {
    let d = startDefi('6-7', 5);
    const q1 = d.current;
    expect([6, 7]).toContain(q1.a === 6 || q1.a === 7 ? q1.a : q1.b);
    d = answerDefi(d, q1.answer).defi;
    const q2 = d.current;
    const r = answerDefi(d, q2.answer + 1);
    expect(r.ok).toBe(false);
    expect(r.defi.correct).toBe(1);
    expect(r.defi.answered).toBe(2);
    expect(r.defi.mistakes).toEqual([q2]);
  });
  it('ne repose pas deux fois de suite la même question', () => {
    let d = startDefi('2-5-10', 9);
    for (let i = 0; i < 100; i++) {
      const prev = d.current;
      d = answerDefi(d, prev.answer).defi;
      expect(d.current.a === prev.a && d.current.b === prev.b).toBe(false);
    }
  });
  it('toutes les séries sont valides, série inconnue → première', () => {
    for (const s of DEFI_SETS) expect(startDefi(s.id, 1).set.id).toBe(s.id);
    expect(startDefi('nope', 1).set.id).toBe(DEFI_SETS[0]!.id);
  });
  it('médailles', () => {
    expect(medal(3)).toBeNull();
    expect(medal(8)).toBe('bronze');
    expect(medal(15)).toBe('argent');
    expect(medal(30)).toBe('or');
  });
});
