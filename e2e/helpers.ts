import { expect, type Page } from '@playwright/test';

export interface SeedOptions {
  readonly classe?: string;
  readonly done?: number;
  readonly mastery?: Record<string, unknown>;
  readonly creatures?: readonly string[];
  readonly settings?: Record<string, unknown>;
  readonly second?: boolean;
}

/** Sauvegarde brute (format v1) avec `done` étapes réussies. */
export function seedSave(o: SeedOptions = {}): string {
  const steps: Record<string, unknown> = {};
  for (let n = 1; n <= (o.done ?? 0); n++) steps[String(n)] = { bestStars: n % 4 === 0 ? 2 : 3, times: 1, lastDay: 0 };
  const kid = (id: string, name: string) => ({
    id, name, avatar: 'tortue', classe: o.classe ?? 'CP', createdDay: 0, steps, mastery: o.mastery ?? {},
    creatures: o.creatures ?? [], practice: {}, defis: {}, settings: o.settings ?? {},
  });
  return JSON.stringify({ version: 1, activeId: 'p1', voiceURI: null, profiles: o.second ? [kid('p1', 'Léa'), { ...kid('p2', 'Noé'), steps: {} }] : [kid('p1', 'Léa')] });
}

export async function openWithSave(page: Page, save: string | null): Promise<void> {
  if (save) await page.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('numa.save', s); sessionStorage.setItem('seeded', '1'); } }, save);
  await page.goto('/?e2e=1');
}

async function state(page: Page): Promise<string> {
  if ((await page.getByTestId('bilan').count()) > 0) return 'fin';
  const s = page.getByTestId('seance');
  return `${await s.getAttribute('data-reponse')}|${await page.locator('.perle--ici').count()}|${await page.locator('.perle--or, .perle--ok').count()}`;
}

/** Répond à l'exercice courant (faux d'abord si demandé). Renvoie false à la fin. */
export async function answerCurrent(page: Page, mode: 'juste' | 'faux-puis-juste' | 'deux-fautes' = 'juste'): Promise<boolean> {
  const seance = page.getByTestId('seance');
  if ((await seance.count()) === 0) return false;
  const answer = (await seance.getAttribute('data-reponse')) ?? '';
  const kind = await seance.getAttribute('data-mode');
  const before = await state(page);
  const give = async (value: string): Promise<void> => {
    if (kind === 'clavier') {
      for (const ch of value) await page.getByTestId(`touche-${ch === ',' ? 'virgule' : ch}`).click();
      await page.getByTestId('valider').click();
    } else {
      await page.locator(`[data-testid=choix][data-choix="${value}"]`).click();
    }
  };
  const wrong = async (): Promise<void> => {
    if (kind === 'clavier') return give(answer === '1' ? '2' : '1');
    const w = page.locator(`[data-testid=choix]:not([data-choix="${answer}"]):not([disabled])`).first();
    await w.click();
  };
  if (mode !== 'juste') await wrong();
  if (mode === 'deux-fautes') {
    await wrong();
    await expect(page.getByTestId('correction')).toBeVisible();
    await page.getByTestId('compris').click();
  } else await give(answer);
  await expect.poll(() => state(page), { timeout: 8000 }).not.toBe(before);
  return true;
}

export async function playWholeSession(page: Page, pattern: (i: number) => 'juste' | 'faux-puis-juste' | 'deux-fautes' = () => 'juste'): Promise<void> {
  for (let i = 0; i < 40; i++) {
    if ((await page.getByTestId('bilan').count()) > 0) return;
    await answerCurrent(page, pattern(i));
  }
  throw new Error('La séance ne se termine pas');
}

export async function openParent(page: Page): Promise<void> {
  await page.getByTestId('bouton-parent').click();
  const answer = (await page.getByTestId('question').getAttribute('data-reponse'))!;
  for (const d of answer) await page.getByTestId(`touche-${d}`).click();
  await page.getByTestId('valider-barriere').click();
  await expect(page.getByTestId('parent')).toBeVisible();
}
