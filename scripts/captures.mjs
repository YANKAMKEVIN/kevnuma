// Captures de présentation (tablette et téléphone). Usage :
//   npm run build && npm run preview &   puis   node scripts/captures.mjs <dossier>
import { chromium, devices } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] ?? 'captures';
mkdirSync(out, { recursive: true });
const URL = 'http://localhost:4173/?e2e=1';
const today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

function save() {
  const steps = {};
  for (let n = 1; n <= 20; n++) steps[n] = { bestStars: n % 4 ? 3 : 2, times: 1, lastDay: today - 1 };
  const practice = {};
  [12, 8, 0, 15, 10, 6, 11, 9, 14, 3, 0, 12, 10, 7].forEach((m, i) => (practice[today - 13 + i] = m * 60));
  const st = (box, seen, correct, d = 1) => ({ box, seen, correct, lastDay: today - d });
  return JSON.stringify({
    version: 1, activeId: 'p1', voiceURI: null,
    profiles: [
      { id: 'p1', name: 'Léa', avatar: 'tortue', classe: 'CE2', createdDay: today - 30, steps, creatures: ['hippocampe', 'poisson-clown', 'tortue-marine', 'pieuvre', 'meduse'], practice, defis: { '6-7': 17 }, settings: {},
        mastery: { add10: st(5, 15, 14), sous10: st(1, 8, 3, 2), denombrer10: st(5, 12, 12), add20: st(3, 9, 7, 3), dizaines: st(4, 10, 9), lire100: st(2, 7, 4), centaines: st(3, 8, 6), add2ch: st(2, 6, 4) } },
      { id: 'p2', name: 'Noé', avatar: 'crabe', classe: 'CP', createdDay: today - 3, steps: { 1: { bestStars: 3, times: 1, lastDay: today } }, mastery: {}, creatures: [], practice: {}, defis: {}, settings: {} },
    ],
  });
}

async function shoot(ctxOpts, prefix) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...ctxOpts, reducedMotion: 'reduce', locale: 'fr-FR' });
  const page = await ctx.newPage();
  const snap = async (name) => {
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/${prefix}${name}.png` });
  };
  const fresh = async (seed) => {
    await page.goto(URL);
    await page.evaluate((s) => { localStorage.clear(); if (s) localStorage.setItem('numa.save', s); }, seed);
    await page.goto(URL);
  };
  const answer = async () => {
    const s = page.getByTestId('seance');
    const rep = await s.getAttribute('data-reponse');
    if ((await s.getAttribute('data-mode')) === 'clavier') {
      for (const ch of rep) await page.getByTestId(`touche-${ch === ',' ? 'virgule' : ch}`).click();
      await page.getByTestId('valider').click();
    } else await page.locator(`[data-testid=choix][data-choix="${rep}"]`).click();
    await page.waitForTimeout(1300);
  };
  const play = async (n, shots) => {
    await page.goto(URL);
    await page.getByTestId('explorateur').first().click();
    await page.getByTestId(`etape-${n}`).click();
    await page.getByTestId('commencer').click();
    for (let i = 0; i < shots; i++) {
      await snap(`10_exo_etape${n}_${i + 1}`);
      await answer();
    }
  };

  await fresh(null);
  await snap('01_accueil_nouveau');
  await fresh(save());
  await snap('02_accueil');
  await page.getByTestId('explorateur').first().click();
  await snap('03_carte');
  await page.getByTestId('etape-21').click();
  await snap('04_depart');
  for (const n of [3, 9, 14, 21, 25]) await play(n, 2);
  // Correction après deux erreurs.
  await page.goto(URL);
  await page.getByTestId('explorateur').first().click();
  await page.getByTestId('etape-11').click();
  await page.getByTestId('commencer').click();
  for (let k = 0; k < 2; k++) {
    const rep = await page.getByTestId('seance').getAttribute('data-reponse');
    if ((await page.getByTestId('seance').getAttribute('data-mode')) === 'clavier') {
      await page.getByTestId(rep === '1' ? 'touche-2' : 'touche-1').click();
      await page.getByTestId('valider').click();
    } else await page.locator(`[data-testid=choix]:not([data-choix="${rep}"]):not([disabled])`).first().click();
    await page.waitForTimeout(400);
  }
  await snap('11_correction');
  await page.getByTestId('compris').click();
  for (let i = 0; i < 12 && !(await page.getByTestId('bilan').count()); i++) await answer();
  await snap('12_bilan');
  await page.goto(URL);
  await page.getByTestId('explorateur').first().click();
  await page.getByTestId('bouton-aquarium').click();
  await snap('13_aquarium');
  await page.getByTestId('retour').click();
  await page.getByTestId('bouton-defi').click();
  await snap('14_defi_menu');
  await page.getByTestId('serie-6-7').click();
  for (let i = 0; i < 4; i++) {
    const r = await page.getByTestId('defi-jeu').getAttribute('data-reponse');
    for (const c of r) await page.getByTestId(`touche-${c}`).click();
    if (i < 3) await page.getByTestId('valider').click();
  }
  await snap('15_defi_jeu');
  await page.goto(URL);
  await page.getByTestId('bouton-parent').click();
  await snap('16_barriere');
  const rep = await page.getByTestId('question').getAttribute('data-reponse');
  for (const d of rep) await page.getByTestId(`touche-${d}`).click();
  await page.getByTestId('valider-barriere').click();
  await snap('17_parent_progres');
  await page.getByTestId('onglet-reglages').click();
  await snap('18_parent_reglages');
  await browser.close();
}

await shoot({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 }, 'tablette_');
await shoot({ ...devices['iPhone 13'] }, 'mobile_');
console.log('ok');
