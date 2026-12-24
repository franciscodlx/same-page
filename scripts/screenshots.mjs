// Takes the screenshots in docs/screenshots from a running server (default http://localhost:7360).
import { mkdirSync } from 'node:fs';
import { chromium, devices } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:7360';
const out = 'docs/screenshots';
const { scenes } = await (await fetch(`${base}/healthz`)).json();
if (scenes !== 'practice') {
  throw new Error('This server shows licensed match scenes. Start it without STL_DATA_DIR (ADR 0005).');
}
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const wall = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const phone = await (await browser.newContext({ ...devices['Pixel 7'], reducedMotion: 'reduce' })).newPage();
const shot = (page, name) => page.screenshot({ path: `${out}/${name}.png` });
const press = (page, name) => page.getByRole('button', { name, exact: true }).click();

await wall.goto(base);
await shot(wall, '01-home');
await wall.goto(`${base}/setup`);
await wall.getByLabel('Opponent').selectOption('practice-owls');
await wall.getByText('5 of 5 scenes chosen').waitFor();
await wall.getByText('Granite Owls: 6 scenes', { exact: false }).last().waitFor();
await wall.screenshot({ path: `${out}/10-setup.png`, fullPage: true });
await press(wall, 'Open the room');
await wall.getByRole('img', { name: /QR/ }).waitFor();
const code = wall.url().split('/').at(-1);
await phone.goto(`${base}/play/${code}`);
await phone.getByLabel('Your name or nickname').fill('Ana');
await phone.getByRole('radio', { name: 'Top' }).check();
await shot(phone, '02-phone-join');
await press(phone, 'Take my seat');
await press(wall, 'Fill empty seats with practice teammates');
await wall.getByText('5 of 5 seated').waitFor();
await shot(wall, '03-lobby');
await press(wall, 'Start the first scene');
await wall.getByText('4 of 5 have answered').waitFor();
await shot(wall, '04-scene');
await phone.getByRole('radio', { name: 'Give dragon' }).check();
await shot(phone, '05-phone-call');
// The same phone in the other languages: only what it shows changes.
for (const [language, name] of [
  ['ko', '13-phone-korean'],
  ['es', '14-phone-spanish'],
]) {
  await phone.locator('.language').selectOption(language);
  await shot(phone, name);
}
await phone.locator('.language').selectOption('en');
await press(phone, 'Next');
await phone.getByRole('radio', { name: 'Top lane' }).check();
await shot(phone, '06-phone-place');
await press(phone, 'Next');
await phone.getByRole('radio', { name: 'Top river' }).check();
await press(phone, 'Next');
await press(phone, 'Sure, send it');
await wall.getByText('Everyone has answered').waitFor();
await press(wall, 'Reveal the answers');
await phone.getByText('What the team in this match did').waitFor();
await shot(wall, '07-reveal');
await phone.screenshot({ path: `${out}/08-phone-reveal.png`, fullPage: true });
for (let i = 0; i < 4; i++) {
  await press(wall, 'Next scene');
  await wall.getByRole('button', { name: /^Reveal/ }).click();
}
await press(wall, 'End and see what to review');
await wall.getByRole('heading', { name: /^Review/ }).waitFor();
await shot(wall, '09-review');
await wall.getByRole('link', { name: 'Past sessions' }).click();
await wall.getByRole('link', { name: /Granite Owls/ }).waitFor();
await shot(wall, '11-past-sessions');

// A second session on the same objective, so there is something to compare.
await wall.goto(`${base}/setup?opponent=practice-owls&objective=dragon`);
await wall.getByText('3 of 5 scenes chosen').waitFor();
await press(wall, 'Open the room');
await press(wall, 'Fill empty seats with practice teammates');
await press(wall, 'Start the first scene');
for (let i = 0; i < 3; i++) {
  await wall.getByRole('button', { name: /^Reveal/ }).click();
  if (i < 2) await press(wall, 'Next scene');
}
await press(wall, 'End and see what to review');
await wall.getByRole('link', { name: 'Past sessions' }).click();
await wall.getByRole('table').first().waitFor();
await wall.screenshot({ path: `${out}/12-comparison.png`, fullPage: true });
await browser.close();
