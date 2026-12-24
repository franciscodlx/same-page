import { devices, expect, test, type Browser, type Page } from '@playwright/test';
import { practiceScenes } from '../apps/api/src/infrastructure/practice-scenes';
import { LANGS, TEXTS, write, type Lang, type Role } from '../packages/core/src/index';
import { expectAccessible, openRoom } from './support';

const LOCALES: Record<Lang, string> = { en: 'en-US', ko: 'ko-KR', es: 'es-MX' };
const scenes = practiceScenes.scenes().map(({ scene }) => scene);

/** The narrowest phone we support. */
async function phoneIn(browser: Browser, locale: string, path: string): Promise<Page> {
  const context = await browser.newContext({
    ...devices['Pixel 7'],
    viewport: { width: 320, height: 640 },
    baseURL: 'http://localhost:7369',
    locale,
  });
  const phone = await context.newPage();
  await phone.goto(path);
  return phone;
}

/** Every visible word is inside the screen and inside whatever would cut it. */
const cutText = (page: Page) =>
  page.evaluate(() => {
    const cut: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!node.textContent?.trim() || !parent?.checkVisibility()) continue;
      if (parent.closest('.visually-hidden, script, style, option')) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const { left, right } = range.getBoundingClientRect();
      const clip = parent.closest('.map')?.getBoundingClientRect() ?? { left: 0, right: innerWidth };
      if (left < clip.left - 0.5 || right > clip.right + 0.5) cut.push(node.textContent);
    }
    // A label on the map can also be under the marker of someone else.
    const labels = [...document.querySelectorAll<HTMLElement>('.actor small')];
    const markers = [...document.querySelectorAll<HTMLElement>('.actor .token')];
    for (const label of labels) {
      const a = label.getBoundingClientRect();
      const covered = markers.some((marker) => {
        const b = marker.getBoundingClientRect();
        // One pixel of a round border may touch it.
        return a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      });
      if (covered) cut.push(`covered: ${label.textContent}`);
    }
    // A closed select cuts its text without telling anyone.
    for (const select of document.querySelectorAll('select'))
      if (select.scrollWidth > select.clientWidth) cut.push(select.value);
    if (document.documentElement.scrollWidth > innerWidth) cut.push('the page scrolls sideways');
    return cut;
  });

async function check(phone: Page, lang: Lang) {
  await expect(phone.locator('html')).toHaveAttribute('lang', lang);
  await expectAccessible(phone);
  expect(await cutText(phone)).toEqual([]);
}

test('one room, one phone per language, and the shared screen in English', async ({ page, browser }) => {
  test.slow();
  const code = await openRoom(page, 'No time limit');
  await expect(page.getByText('localhost:7369/play')).toBeVisible();
  const { keepDays } = (await (await page.request.get('/api/about')).json()) as { keepDays: number };
  expect(keepDays).toBe(30);

  const seats: Record<Lang, Role> = { en: 'top', ko: 'mid', es: 'support' };
  const phones = await Promise.all(
    LANGS.map(async (lang) => {
      const text = TEXTS[lang];
      const phone = await phoneIn(browser, LOCALES[lang], `/play/${code}`);
      await expect(phone.getByRole('heading', { level: 1 })).toHaveText(text.joinRoom(code));
      // Whoever scans the code never sees the footer of the start page: the notice is beside the field.
      await expect(phone.getByText(text.keeps(keepDays))).toBeVisible();
      await expect(phone.getByLabel(text.nickname)).toHaveAccessibleDescription(text.keeps(keepDays));
      await check(phone, lang);
      await phone.getByLabel(text.nickname).fill('Kim');
      await phone.getByRole('radio', { name: text.roles[seats[lang]] }).check();
      await phone.getByRole('button', { name: text.takeSeat }).click();
      await expect(phone.getByRole('heading', { name: text.seated })).toBeVisible();
      await check(phone, lang);
      return { lang, text, phone };
    }),
  );

  await page.getByRole('button', { name: 'Start the first scene' }).click();
  const { brief, outcome } = scenes[0]!;
  await Promise.all(
    phones.map(async ({ lang, text, phone }) => {
      const next = phone.getByRole('button', { name: text.next, exact: true });
      await expect(phone.getByRole('heading', { level: 1 })).toHaveText(write(brief.question, text));
      for (const line of brief.situation) await expect(phone.getByText(write(line, text))).toBeVisible();
      await phone.getByText(text.positions).click();
      await check(phone, lang);
      const call = brief.options[lang === 'es' ? 1 : 0]!;
      await phone.getByRole('radio', { name: write(call.label, text) }).check();
      await next.click();
      await expect(phone.getByRole('heading', { name: text.whereYou })).toBeFocused();
      await phone.getByRole('radio', { name: text.zones.dragon_pit, exact: true }).check();
      await check(phone, lang);
      await next.click();
      await phone.getByRole('radio', { name: text.zones.bot_lane, exact: true }).check();
      await check(phone, lang);
      await next.click();
      await expect(phone.getByRole('heading', { name: text.howSure })).toBeVisible();
      await check(phone, lang);
      await phone.getByRole('button', { name: text.sure, exact: true }).click();
      await expect(phone.getByRole('heading', { name: text.sent })).toBeVisible();
      await check(phone, lang);
    }),
  );
  await expect(page.getByText('Everyone has answered.')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await page.getByRole('button', { name: 'Reveal the answers' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Two different calls, 2 to 1');
  for (const { lang, text, phone } of phones) {
    await expect(phone.getByRole('heading', { level: 1 })).toHaveText(text.differentCalls(2, [2, 1]));
    await expect(phone.getByText(outcome.map((line) => write(line, text)).join(' '))).toBeVisible();
    await check(phone, lang);
  }
  await page.getByRole('button', { name: 'End and see what to review' }).click();
  for (const { lang, text, phone } of phones) {
    await expect(phone.getByRole('heading', { name: text.over })).toBeVisible();
    await check(phone, lang);
  }
});

test('a player changes language in the middle of an answer and loses nothing', async ({ page, browser }) => {
  const code = await openRoom(page, 'No time limit');
  // A language we do not have starts in English.
  const phone = await phoneIn(browser, 'fr-FR', `/play/${code}`);
  await phone.getByLabel(TEXTS.en.nickname).fill('Kim');
  await phone.getByRole('radio', { name: 'Jungle' }).check();
  await phone.getByRole('button', { name: TEXTS.en.takeSeat }).click();
  await page.getByRole('button', { name: 'Fill empty seats' }).click();
  await page.getByRole('button', { name: 'Start the first scene' }).click();
  await phone.getByRole('radio', { name: 'Set up and contest dragon' }).check();
  await phone.getByRole('button', { name: 'Next' }).click();
  await phone.getByRole('radio', { name: 'Dragon pit' }).check();

  const requests: string[] = [];
  phone.on('request', (request) => requests.push(request.url()));
  await phone.getByLabel('Language').selectOption('한국어');
  const { ko } = TEXTS;
  await expect(phone.getByRole('heading', { level: 1 })).toHaveText(ko.whereYou);
  await expect(phone.getByRole('radio', { name: ko.zones.dragon_pit, exact: true })).toBeChecked();
  await phone.getByRole('button', { name: ko.back }).click();
  await expect(
    phone.getByRole('radio', { name: write(scenes[0]!.brief.options[0]!.label, ko) }),
  ).toBeChecked();
  expect(requests).toEqual([]);

  await phone.reload();
  await expect(phone.getByText(ko.youAre('jungle'))).toBeVisible();
  await expect(phone).toHaveTitle(`${ko.room(code)} | Same Page`);
});

for (const lang of LANGS)
  test(`whoever types the code does it in their language: ${lang}`, async ({ page, browser }) => {
    const code = await openRoom(page);
    const text = TEXTS[lang];
    const phone = await phoneIn(browser, LOCALES[lang], '/play');
    await expect(phone.getByRole('heading', { name: text.enterCode })).toBeVisible();
    await check(phone, lang);
    await phone.getByLabel(text.roomCode, { exact: true }).fill('zzzzz');
    await phone.getByRole('button', { name: text.joinTheRoom }).click();
    await expect(phone.getByRole('alert')).toHaveText(text.errors.room_not_found);
    await check(phone, lang);
    await phone.getByLabel(text.roomCode, { exact: true }).fill(code.toLowerCase());
    await phone.getByRole('button', { name: text.joinTheRoom }).click();
    await expect(phone.getByRole('heading', { level: 1 })).toHaveText(text.joinRoom(code));

    await phone.goto('/play/ZZZZZ');
    await expect(phone.getByRole('heading', { name: text.notAvailable })).toBeVisible();
    await check(phone, lang);
  });

test('the web app that anyone can download has no scene in it', async ({ page }) => {
  await page.goto('/');
  const source = (await page.locator('script[src]').getAttribute('src'))!;
  const app = await (await page.request.get(source)).text();
  expect(app).toContain(TEXTS.ko.takeSeat);
  for (const { brief, outcome } of scenes)
    for (const lang of LANGS)
      for (const line of [brief.title, ...brief.situation, ...outcome])
        expect(app).not.toContain(write(line, TEXTS[lang]));
});
