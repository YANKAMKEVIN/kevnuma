import { describe, expect, it } from 'vitest';
import { migrate, MigrationError } from './migrations';
import { emptySave, newProfile, SAVE_VERSION, type SaveData } from './schema';
import { BACKUP_KEY, checksum, decode, load, MAIN_KEY, memoryStore, persist, serialize, type KeyValueStore } from './storage';
import { validateSave } from './validate';

const sample = (): SaveData => ({
  ...emptySave(),
  profiles: [{ ...newProfile('p1', 'Léa', 'crabe', 'CE1', 20), steps: { 9: { bestStars: 2, times: 1, lastDay: 20 } }, mastery: { add20: { box: 2, seen: 4, correct: 3, lastDay: 20 } }, creatures: ['hippocampe'] }],
  activeId: 'p1',
});

describe('sauvegarde : écriture et relecture', () => {
  it('aller-retour sans perte', () => {
    const store = memoryStore();
    expect(persist(store, sample())).toBe('ok');
    const r = load(store);
    expect(r.source).toBe('main');
    expect(r.recovered).toBe(false);
    expect(r.save).toEqual(sample());
  });

  it('stockage vide → sauvegarde neuve', () => {
    const r = load(memoryStore());
    expect(r).toEqual({ save: emptySave(), source: 'empty', recovered: false });
  });

  it('la sauvegarde précédente devient la copie de secours', () => {
    const store = memoryStore();
    persist(store, sample());
    const first = store.getItem(MAIN_KEY);
    persist(store, { ...sample(), voiceURI: 'x' });
    expect(store.getItem(BACKUP_KEY)).toBe(first);
  });

  it('sauvegarde principale abîmée → copie de secours restaurée', () => {
    const store = memoryStore();
    persist(store, sample());
    persist(store, sample());
    store.setItem(MAIN_KEY, store.getItem(MAIN_KEY)!.slice(0, 40));
    const r = load(store);
    expect(r.source).toBe('backup');
    expect(r.recovered).toBe(true);
    expect(r.save.profiles[0]!.name).toBe('Léa');
  });

  it('somme de contrôle : une modification est détectée', () => {
    const text = serialize(sample());
    const tampered = text.replace('"Léa"', '"Zoé"');
    expect(decode(tampered)).toBeNull();
    expect(decode(text)).not.toBeNull();
    expect(checksum('abc')).toMatch(/^[0-9a-f]{8}$/);
    expect(checksum('abc')).not.toBe(checksum('abd'));
  });

  it('tout est abîmé → neuf, en le signalant', () => {
    const store = memoryStore();
    store.setItem(MAIN_KEY, '{oups');
    store.setItem(BACKUP_KEY, 'null');
    const r = load(store);
    expect(r.source).toBe('empty');
    expect(r.recovered).toBe(true);
  });

  it('accepte un export brut (sans enveloppe)', () => {
    expect(decode(JSON.stringify(sample()))).toEqual(sample());
    expect(decode(null)).toBeNull();
    expect(decode('42')).toBeNull();
  });

  it('stockage plein ou en panne', () => {
    const quota: KeyValueStore = {
      getItem: () => null,
      setItem: () => {
        const e = new Error('plein');
        e.name = 'QuotaExceededError';
        throw e;
      },
      removeItem: () => undefined,
    };
    expect(persist(quota, sample())).toBe('quota');
    const broken: KeyValueStore = { ...quota, setItem: () => { throw new Error('x'); } };
    expect(persist(broken, sample())).toBe('error');
    const unreadable: KeyValueStore = { ...quota, getItem: () => { throw new Error('refusé'); } };
    expect(load(unreadable).source).toBe('empty');
  });
});

describe('sauvegarde : migrations', () => {
  it('la version courante passe telle quelle', () => {
    expect(migrate({ version: SAVE_VERSION, profiles: [] })).toEqual({ version: SAVE_VERSION, profiles: [] });
  });
  it('enchaîne les migrations jusqu’à la cible', () => {
    const migs = { 1: (d: Record<string, unknown>) => ({ ...d, a: 1 }), 2: (d: Record<string, unknown>) => ({ ...d, b: 2 }) };
    expect(migrate({ version: 1 }, migs, 3)).toEqual({ version: 3, a: 1, b: 2 });
  });
  it('refuse une sauvegarde plus récente que l’appli, ou illisible', () => {
    expect(() => migrate({ version: SAVE_VERSION + 1 })).toThrow(MigrationError);
    expect(() => migrate(null)).toThrow(MigrationError);
    expect(() => migrate([1])).toThrow(MigrationError);
    expect(() => migrate({ version: 0 })).toThrow(MigrationError);
    expect(() => migrate({ version: 1 }, {}, 2)).toThrow(/Pas de migration/);
  });
  it('sans numéro de version, on suppose la v1', () => {
    expect(migrate({ profiles: [] })).toEqual({ profiles: [] });
  });
});

describe('sauvegarde : validation réparatrice', () => {
  it('répare les champs abîmés sans perdre le reste', () => {
    const raw = {
      version: SAVE_VERSION,
      activeId: 'inconnu',
      voiceURI: 42,
      profiles: [
        {
          id: 'p1', name: '   ', avatar: 'licorne', classe: 'CM3', createdDay: -5,
          steps: { 1: { bestStars: 9, times: 2, lastDay: 3 }, 99: { bestStars: 3 }, abc: {}, __proto__: { bestStars: 3 } },
          mastery: { add10: { box: 12, seen: 3, correct: 7, lastDay: 1 }, inconnue: { box: 1, seen: 1, correct: 1, lastDay: 1 } },
          creatures: ['hippocampe', 'licorne', 'hippocampe'],
          practice: { 10: 120, 11: -4, 12: 'x', 13: 1e9 },
          defis: { '6-7': 18.6 },
          settings: { input: 'voix', sfx: 'oui', speechRate: 5, dailyGoal: 1, chrono: false },
        },
        { id: 'p1', name: 'Doublon' },
        { name: 'sans id' },
      ],
    };
    const v = validateSave(raw)!;
    expect(v.profiles).toHaveLength(1);
    const p = v.profiles[0]!;
    expect(p.name).toBe('Explorateur');
    expect(p.avatar).toBe('poisson');
    expect(p.classe).toBe('CP');
    expect(p.createdDay).toBe(0);
    expect(p.steps).toEqual({ 1: { bestStars: 3, times: 2, lastDay: 3 } });
    expect(p.mastery).toEqual({ add10: { box: 5, seen: 3, correct: 3, lastDay: 1 } });
    expect(p.creatures).toEqual(['hippocampe']);
    expect(p.practice).toEqual({ 10: 120, 13: 86_400 });
    expect(p.defis).toEqual({ '6-7': 19 });
    expect(p.settings).toEqual({ input: 'auto', sfx: true, voix: true, speechRate: 1.2, dailyGoal: 5, chrono: false });
    expect(v.activeId).toBe('p1');
    expect(v.voiceURI).toBeNull();
  });
  it('rejette ce qui n’est pas une sauvegarde', () => {
    expect(validateSave(null)).toBeNull();
    expect(validateSave({ version: SAVE_VERSION })).toBeNull();
    expect(validateSave({ version: 99, profiles: [] })).toBeNull();
  });
  it('limite le nombre de profils à 8', () => {
    const profiles = Array.from({ length: 12 }, (_, i) => newProfile(`p${i}`, `E${i}`, 'poisson', 'CP', 0));
    expect(validateSave({ version: SAVE_VERSION, profiles, activeId: null })!.profiles).toHaveLength(8);
  });
  it('sans profil actif valide, le premier devient actif', () => {
    expect(validateSave({ version: SAVE_VERSION, profiles: [], activeId: 'x' })!.activeId).toBeNull();
  });
});
