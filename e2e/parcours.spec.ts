import { expect, test } from '@playwright/test';
import { answerCurrent, openParent, openWithSave, playWholeSession, seedSave } from './helpers';

test.use({ reducedMotion: 'reduce' });

test('premier lancement : créer un explorateur et réussir la première étape', async ({ page }) => {
  await openWithSave(page, null);
  await expect(page.getByTestId('nouvel-explorateur')).toBeVisible();
  await expect(page.getByTestId('creer')).toBeDisabled();
  await page.getByTestId('prenom').fill('Léa');
  await page.getByTestId('avatar-crabe').click();
  await page.getByTestId('classe-CP').click();
  await page.getByTestId('creer').click();
  await expect(page.getByTestId('carte')).toBeVisible();
  await expect(page.getByTestId('etape-2')).toBeDisabled();
  await page.getByTestId('etape-1').click();
  await page.getByTestId('commencer').click();
  await playWholeSession(page);
  await expect(page.getByTestId('bilan')).toBeVisible();
  await expect(page.locator('.bilan__etoiles')).toHaveAttribute('data-etoiles', '3');
  await page.getByTestId('continuer-carte').click();
  await expect(page.getByTestId('etape-2')).toBeEnabled();
  await expect(page.getByTestId('total-etoiles')).toContainText('3');

  // La progression survit au rechargement.
  await page.waitForTimeout(400);
  await page.reload();
  await page.getByTestId('explorateur').first().click();
  await expect(page.getByTestId('etape-2')).toBeEnabled();
});

test('erreurs : second essai, correction expliquée, étoiles en moins', async ({ page }) => {
  await openWithSave(page, seedSave({ done: 2 }));
  await page.getByTestId('explorateur').click();
  await page.getByTestId('etape-3').click();
  await page.getByTestId('commencer').click();
  // 1er exercice : une erreur puis la bonne réponse → message d'encouragement.
  const seance = page.getByTestId('seance');
  const answer = (await seance.getAttribute('data-reponse'))!;
  const mode = await seance.getAttribute('data-mode');
  if (mode === 'clavier') {
    await page.getByTestId(answer === '1' ? 'touche-2' : 'touche-1').click();
    await page.getByTestId('valider').click();
  } else await page.locator(`[data-testid=choix]:not([data-choix="${answer}"])`).first().click();
  await expect(page.getByTestId('retour-message')).toContainText(/Presque|Pas tout à fait|Oups/);
  await answerCurrent(page, 'juste');
  // 2e exercice : deux erreurs → correction avec la bonne réponse.
  await answerCurrent(page, 'deux-fautes');
  await playWholeSession(page, (i) => (i % 3 === 0 ? 'faux-puis-juste' : 'juste'));
  await expect(page.locator('.bilan__etoiles')).not.toHaveAttribute('data-etoiles', '3');
});

test('quatrième étape : une créature rejoint l’aquarium', async ({ page }) => {
  await openWithSave(page, seedSave({ done: 3 }));
  await page.getByTestId('explorateur').click();
  await page.getByTestId('etape-4').click();
  await expect(page.getByTestId('depart')).toContainText('Hippocampe');
  await page.getByTestId('commencer').click();
  await playWholeSession(page);
  await expect(page.getByTestId('creature-gagnee')).toContainText('hippocampe');
  await page.getByTestId('continuer-carte').click();
  await page.getByTestId('bouton-aquarium').click();
  await expect(page.locator('.creature--la')).toHaveCount(1);
  await page.getByTestId('creature-hippocampe').click();
  await expect(page.getByRole('dialog')).toContainText('Île aux Coquillages');
});

test('trésor d’une île : 12 exercices, niveau relevé, étape suivante', async ({ page }) => {
  await openWithSave(page, seedSave({ done: 7 }));
  await page.getByTestId('explorateur').click();
  await page.getByTestId('etape-8').click();
  await page.getByTestId('commencer').click();
  await expect(page.locator('.perle')).toHaveCount(12);
  await expect(page.getByTestId('seance')).not.toHaveAttribute('data-niveau', '0');
  await playWholeSession(page);
  await expect(page.getByTestId('bilan')).toContainText('Trésor trouvé');
  await page.getByTestId('etape-suivante').click();
  await expect(page.getByTestId('seance')).toBeVisible();
});

test('classe CM2 : décimaux au clavier avec la virgule', async ({ page }) => {
  await openWithSave(page, seedSave({ classe: 'CM2', settings: { input: 'clavier' } }));
  await page.getByTestId('explorateur').click();
  await expect(page.getByTestId('etape-41')).toBeEnabled();
  await expect(page.getByTestId('etape-42')).toBeDisabled();
  await page.getByTestId('etape-41').click();
  await page.getByTestId('commencer').click();
  await expect(page.getByTestId('seance')).toHaveAttribute('data-mode', 'clavier');
  await playWholeSession(page);
  await page.getByTestId('etape-suivante').click();
  await playWholeSession(page);
  await page.getByTestId('etape-suivante').click();
  // Étape 43 : les décimaux (la virgule s'affiche quand la réponse en a une).
  const seen = new Set<string>();
  for (let i = 0; i < 10; i++) {
    if ((await page.getByTestId('bilan').count()) > 0) break;
    const a = (await page.getByTestId('seance').getAttribute('data-reponse'))!;
    if (a.includes(',')) {
      seen.add('virgule');
      await expect(page.getByTestId('touche-virgule')).toBeVisible();
    }
    await answerCurrent(page);
  }
  expect(seen.has('virgule')).toBe(true);
});

test('révisions proposées quand des compétences sont fragiles', async ({ page }) => {
  await openWithSave(page, seedSave({ done: 6, mastery: { add10: { box: 1, seen: 6, correct: 2, lastDay: 1 }, sous10: { box: 1, seen: 5, correct: 1, lastDay: 1 } } }));
  await page.getByTestId('explorateur').click();
  await page.getByTestId('bouton-revision').click();
  await expect(page.getByTestId('seance')).toHaveAttribute('data-skill', /add10|sous10/);
  await playWholeSession(page);
  await expect(page.getByTestId('bilan')).toContainText('Révision réussie');
});

test('défi des tables : chrono, score, record, erreurs à revoir', async ({ page }) => {
  await openWithSave(page, seedSave({ done: 2 }));
  await page.getByTestId('explorateur').click();
  await page.getByTestId('bouton-defi').click();
  await page.getByTestId('serie-6-7').click();
  for (let i = 0; i < 6; i++) {
    const r = (await page.getByTestId('defi-jeu').getAttribute('data-reponse'))!;
    const v = i === 2 ? '1' : r;
    for (const c of v) await page.getByTestId(`touche-${c}`).click();
    await page.getByTestId('valider').click();
  }
  await expect(page.getByTestId('defi-points')).toContainText('5');
  await page.getByTestId('defi-stop').click();
  await expect(page.getByTestId('defi-fin')).toContainText('Nouveau record');
  await expect(page.getByTestId('defi-score')).toContainText('5');
  await expect(page.locator('.defi__erreurs li')).toHaveCount(1);
  await page.getByTestId('defi-rejouer').click();
  await expect(page.getByTestId('serie-6-7')).toContainText('5');
});

test('défi sans chronomètre : 20 calculs', async ({ page }) => {
  await openWithSave(page, seedSave({ settings: { chrono: false } }));
  await page.getByTestId('explorateur').click();
  await page.getByTestId('bouton-defi').click();
  await page.getByTestId('serie-2-5-10').click();
  await expect(page.locator('[role=timer]')).toHaveCount(0);
  for (let i = 0; i < 20; i++) {
    const r = (await page.getByTestId('defi-jeu').getAttribute('data-reponse'))!;
    for (const c of r) await page.getByTestId(`touche-${c}`).click();
    await page.getByTestId('valider').click();
  }
  await expect(page.getByTestId('defi-score')).toContainText('20');
});

test('espace parents : barrière, progrès, réglages appliqués', async ({ page }) => {
  await openWithSave(page, seedSave({ done: 5, mastery: { add10: { box: 1, seen: 6, correct: 1, lastDay: 1 } }, second: true }));
  await page.getByTestId('bouton-parent').click();
  await page.getByTestId('touche-1').click();
  await page.getByTestId('valider-barriere').click();
  await expect(page.getByTestId('barriere')).toBeVisible();
  await expect(page.getByRole('alert')).toBeVisible();
  const answer = (await page.getByTestId('question').getAttribute('data-reponse'))!;
  for (const d of answer) await page.getByTestId(`touche-${d}`).click();
  await page.getByTestId('valider-barriere').click();
  await expect(page.getByTestId('progres')).toContainText('5/48');
  await expect(page.getByTestId('a-retravailler')).toContainText('Additions jusqu’à 10');
  await page.getByTestId('onglet-reglages').click();
  await page.getByTestId('reglage-saisie').locator('[data-valeur=clavier]').click();
  await page.getByTestId('onglet-methode').click();
  await expect(page.locator('.methode')).toContainText('Leitner');
  await page.getByTestId('retour').click();
  await page.getByTestId('explorateur').first().click();
  await page.getByTestId('etape-1').click();
  await page.getByTestId('commencer').click();
  await expect(page.getByTestId('seance')).toHaveAttribute('data-mode', 'clavier');
});

test('données : export puis import d’une sauvegarde, suppression d’un profil', async ({ page }) => {
  await openWithSave(page, seedSave({ done: 3, second: true }));
  await openParent(page);
  await page.getByTestId('onglet-donnees').click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('exporter').click()]);
  const path = await download.path();
  await page.getByTestId('supprimer-p2').click();
  await page.getByTestId('confirmer-suppression').click();
  await expect(page.locator('.donnees__profils li')).toHaveCount(1);
  await page.getByTestId('importer').setInputFiles(path!);
  await expect(page.getByTestId('explorateur')).toHaveCount(2);
});

test('sauvegarde abîmée : la copie de secours est restaurée', async ({ page }) => {
  await openWithSave(page, seedSave({ done: 2 }));
  await page.getByTestId('explorateur').click();
  await page.getByTestId('etape-3').click();
  await page.getByTestId('commencer').click();
  await playWholeSession(page);
  await page.waitForTimeout(500);
  await page.evaluate(() => localStorage.setItem('numa.save', '{"abîmé'));
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('copie de secours');
  await page.getByTestId('explorateur').click();
  await expect(page.getByTestId('etape-3')).toBeEnabled();
});

test('accessibilité de base : titres, libellés des boutons, pas de débordement horizontal', async ({ page }) => {
  await openWithSave(page, seedSave({ done: 10 }));
  await page.getByTestId('explorateur').click();
  for (const b of await page.locator('button').all()) {
    const name = (await b.getAttribute('aria-label')) ?? (await b.textContent()) ?? '';
    expect(name.trim().length).toBeGreaterThan(0);
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.getByTestId('etape-11').click();
  await page.getByTestId('commencer').click();
  const o2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(o2).toBeLessThanOrEqual(1);
});
