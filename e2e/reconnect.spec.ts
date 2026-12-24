import { devices, expect, test as base, type Browser, type Page } from '@playwright/test';
import { LANGS, TEXTS, type Lang, type Role } from '../packages/core/src/index';
import { startTunnel } from './tunnel';
import { expectAccessible, openRoom, sitDown } from './support';

const SERVER = 'http://localhost:7369';
const test = base.extend<{ tunnel: Awaited<ReturnType<typeof startTunnel>> }>({
  // Playwright only accepts an object pattern here.
  // eslint-disable-next-line no-empty-pattern
  tunnel: async ({}, use) => {
    const tunnel = await startTunnel(SERVER);
    await use(tunnel);
    tunnel.close();
  },
});

const reconnecting = (page: Page, lang: Lang = 'en') => page.getByText(TEXTS[lang].reconnecting);
/** The last wait can be as long as twelve seconds. */
const RECOVERY = { timeout: 15_000 };

async function phoneIn(browser: Browser, lang: Lang, baseURL: string): Promise<Page> {
  const context = await browser.newContext({
    ...devices['Pixel 7'],
    viewport: { width: 320, height: 640 },
    locale: lang,
    baseURL,
  });
  return context.newPage();
}

test('a restart in the middle of a scene: phones keep their answer, and catch up by themselves', async ({
  page,
  browser,
  tunnel,
}) => {
  test.slow();
  // The coach is on another network and goes on during the outage.
  const code = await openRoom(page, 'No time limit');
  const seats: Record<Lang, Role> = { en: 'top', ko: 'mid', es: 'support' };
  const phones = await Promise.all(
    LANGS.map(async (lang) => {
      const phone = await phoneIn(browser, lang, tunnel.url);
      const text = TEXTS[lang];
      await phone.goto(`/play/${code}`);
      await phone.getByLabel(text.nickname).fill('Kim');
      await phone.getByRole('radio', { name: text.roles[seats[lang]] }).check();
      await phone.getByRole('button', { name: text.takeSeat }).click();
      await expect(phone.getByRole('heading', { name: text.seated })).toBeVisible();
      return { lang, text, phone };
    }),
  );
  await page.getByRole('button', { name: 'Start the first scene' }).click();
  for (const { phone, lang } of phones) {
    await phone.locator('input[name=call]').first().check();
    await expect(reconnecting(phone, lang)).toBeHidden();
  }

  const top = (phone: Page) =>
    phone.locator('h1').evaluate((title) => title.getBoundingClientRect().top + scrollY);
  const before = await Promise.all(phones.map(({ phone }) => top(phone)));
  tunnel.set('everything');
  for (const [i, { phone, lang, text }] of phones.entries()) {
    await expect(reconnecting(phone, lang)).toBeVisible();
    // Nothing moves under a finger when the message appears.
    expect(await top(phone)).toBe(before[i]);
    await expect(phone.locator('input[name=call]').first()).toBeChecked();
    await phone.getByRole('button', { name: text.next, exact: true }).click();
    await expect(phone.getByRole('heading', { name: text.whereYou })).toBeVisible();
    await expectAccessible(phone);
    expect(await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
  }
  await page.getByRole('button', { name: 'Reveal without waiting' }).click();

  tunnel.set('none');
  for (const { phone, lang, text } of phones) {
    await expect(phone.getByText(text.whatHappened)).toBeVisible(RECOVERY);
    await expect(reconnecting(phone, lang)).toBeHidden();
  }
  // Not only the last view: the event stream is back too.
  await page.getByRole('button', { name: 'Next scene' }).click();
  for (const { phone } of phones) await expect(phone.locator('input[name=call]').first()).toBeVisible();
});

test('the shared screen keeps the room during a restart, and hears about new players after it', async ({
  page,
  browser,
  tunnel,
}) => {
  await page.goto(tunnel.url);
  await page.getByRole('button', { name: 'Open a room' }).click();
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toContainText('Room');
  const code = page.url().split('/').at(-1)!;
  tunnel.set('everything');
  await expect(reconnecting(page)).toBeVisible();
  await expect(title).toContainText(code);
  await expectAccessible(page);
  await sitDown(browser, code, 'Top', 'Ana');
  tunnel.set('none');
  await expect(page.getByText('1 of 5 seated')).toBeVisible(RECOVERY);
  await expect(reconnecting(page)).toBeHidden();
  await sitDown(browser, code, 'Mid', 'Leo');
  await expect(page.getByText('2 of 5 seated')).toBeVisible();
});

test('a page opened during a restart recovers by itself, whichever it is', async ({
  page,
  browser,
  tunnel,
}) => {
  // One finished session, so Past sessions has something to lose.
  await page.goto(tunnel.url);
  await page.getByRole('button', { name: 'Open a room' }).click();
  await page.getByRole('button', { name: 'Fill empty seats' }).click();
  await page.getByRole('button', { name: 'Start the first scene' }).click();
  await page.getByRole('button', { name: /^Reveal/ }).click();
  await page.getByRole('button', { name: 'End and see what to review' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const finished = new URL(page.url()).pathname;
  const other = await openRoom(await (await browser.newContext({ baseURL: SERVER })).newPage());
  const context = page.context();
  const [coach, setup, sessions] = await Promise.all([1, 2, 3].map(() => context.newPage()));
  const phone = await phoneIn(browser, 'ko', tunnel.url);

  tunnel.set('api');
  await Promise.all([
    coach!.goto(tunnel.url + finished),
    setup!.goto(`${tunnel.url}/setup`),
    sessions!.goto(`${tunnel.url}/sessions`),
    phone.goto(`/play/${other}`),
  ]);
  for (const screen of [coach!, setup!, sessions!]) await expect(reconnecting(screen)).toBeVisible();
  await expect(reconnecting(phone, 'ko')).toBeVisible();
  await expect(sessions!.getByText('There are no finished sessions')).toBeHidden();

  tunnel.set('none');
  await expect(coach!.getByRole('heading', { level: 1 })).toBeVisible(RECOVERY);
  await expect(setup!.getByText('5 of 5 scenes chosen')).toBeVisible(RECOVERY);
  await expect(sessions!.getByRole('link', { name: /any opponent/ })).toBeVisible(RECOVERY);
  await expect(phone.getByRole('button', { name: TEXTS.ko.takeSeat })).toBeVisible(RECOVERY);
  for (const screen of [coach!, setup!, sessions!]) await expect(reconnecting(screen)).toBeHidden();
});

test('each attempt waits longer than the one before', async ({ page, tunnel }) => {
  await page.goto(tunnel.url);
  await page.getByRole('button', { name: 'Open a room' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Room');
  await page.waitForLoadState();
  tunnel.calls.length = 0;
  tunnel.set('everything');
  await expect.poll(() => tunnel.calls.filter(({ refused }) => refused).length, { timeout: 12_000 }).toBe(3);
  const times = tunnel.calls.map(({ at }) => at);
  expect(times[2]! - times[1]!).toBeGreaterThan(times[1]! - times[0]!);
});

test('a room that does not exist, and a seat that was freed, are not asked for again', async ({
  page,
  browser,
  tunnel,
}) => {
  const lost = await phoneIn(browser, 'en', tunnel.url);
  await lost.goto('/play/ZZZZZ');
  await expect(lost.getByRole('heading', { name: TEXTS.en.notAvailable })).toBeVisible();
  const code = await openRoom(page);
  const freed = await sitDown(browser, code, 'Top', 'Ana', tunnel.url);
  await page.getByRole('button', { name: 'Free the Top seat' }).click();
  await expect(freed.getByRole('heading', { name: TEXTS.en.seatFreed })).toBeVisible();
  await expect(reconnecting(freed)).toBeHidden();
  tunnel.calls.length = 0;
  // Longer than the first two waits together.
  await page.waitForTimeout(4000);
  expect(tunnel.calls).toEqual([]);
});
