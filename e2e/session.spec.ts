import AxeBuilder from '@axe-core/playwright';
import { devices, expect, test, type Browser, type Page } from '@playwright/test';

async function expectAccessible(page: Page) {
  // Colours are judged once nothing is moving.
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' ')}`)).toEqual([]);
}

async function openRoom(page: Page, time = '45 seconds'): Promise<string> {
  await page.goto('/');
  await page.getByLabel('Time per scene').selectOption(time);
  await page.getByRole('button', { name: 'Open a room' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Room');
  return page.url().split('/').at(-1)!;
}

async function sitDown(browser: Browser, code: string, role: string, name: string): Promise<Page> {
  const context = await browser.newContext({ ...devices['Pixel 7'] });
  const phone = await context.newPage();
  await phone.goto(`/play/${code}`);
  await phone.getByLabel('Your name or nickname').fill(name);
  await phone.getByRole('radio', { name: role }).check();
  await phone.getByRole('button', { name: 'Take my seat' }).click();
  await expect(phone.getByRole('heading', { name: 'You are in' })).toBeVisible();
  return phone;
}

async function answer(phone: Page, call: string, spot: string, teammateSpot: string) {
  await phone.getByRole('radio', { name: call }).check();
  await phone.getByRole('button', { name: 'Next' }).click();
  await expect(phone.getByRole('heading', { name: 'Where do you go?' })).toBeFocused();
  await phone.getByRole('radio', { name: spot, exact: true }).check();
  await phone.getByRole('button', { name: 'Next' }).click();
  await expect(phone.getByRole('heading', { name: /^Where will .* go\?$/ })).toBeFocused();
  await phone.getByRole('radio', { name: teammateSpot, exact: true }).check();
  await phone.getByRole('button', { name: 'Next' }).click();
  await phone.getByRole('button', { name: 'Sure, send it', exact: true }).click();
  await expect(phone.getByRole('heading', { name: 'Answer sent' })).toBeVisible();
}

test('two phones disagree, and the coach sees it only after the reveal', async ({ page, browser }) => {
  const code = await openRoom(page);
  const top = await sitDown(browser, code, 'Top', 'Ana');
  const mid = await sitDown(browser, code, 'Mid', 'Leo');
  await expect(page.getByText('2 of 5 seated')).toBeVisible();
  await page.getByRole('button', { name: 'Start the first scene' }).click();

  await expect(page.getByText('0 of 2 have answered.')).toBeVisible();
  await answer(top, 'Give dragon, take top tower', 'Top lane', 'Top river');
  await expect(page.getByText('1 of 2 have answered.')).toBeVisible();
  await answer(mid, 'Set up and contest dragon', 'Dragon pit', 'Dragon pit');
  await expect(page.getByText('Everyone has answered.')).toBeVisible();
  await expect(page.getByText('What the team in this match did')).toHaveCount(0);

  await page.getByRole('button', { name: 'Reveal the answers' }).click();
  const headline = 'Two different calls, 1 to 1';
  for (const screen of [page, top, mid]) {
    await expect(screen.getByRole('heading', { level: 1 })).toHaveText(headline);
    await expect(screen.getByText('Players who were sure picked different calls.')).toBeVisible();
    await expect(screen.getByText('Mid expected Top at Dragon pit, but Top chose Top lane.')).toBeVisible();
  }
});

test('one person can try a whole session with practice teammates', async ({ page }) => {
  await openRoom(page);
  await expect(page.getByRole('button', { name: 'Start the first scene' })).toBeDisabled();
  await page.getByRole('button', { name: 'Fill empty seats with practice teammates' }).click();
  await page.getByRole('button', { name: 'Start the first scene' }).click();
  for (let scene = 1; scene <= 4; scene++) {
    await expect(page.getByText(`Scene ${scene} of 4`)).toBeVisible();
    await page.getByRole('button', { name: 'Reveal the answers' }).click();
    if (scene < 4) await page.getByRole('button', { name: 'Next scene' }).click();
  }
  await page.getByRole('button', { name: 'End and see what to review' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Review 3 of 4 scenes, in this order');
  await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText(
    'Second dragon, top wave crashing',
  );
  await expectAccessible(page);
});

test('a player can answer with the keyboard alone', async ({ page, browser }) => {
  const code = await openRoom(page, 'No time limit');
  const phone = await sitDown(browser, code, 'Bot', 'Kim');
  await page.getByRole('button', { name: 'Fill empty seats' }).click();
  await page.getByRole('button', { name: 'Start the first scene' }).click();
  await expect(phone.getByText('No time limit')).toBeVisible();
  const press = (key: string) => phone.keyboard.press(key);

  await expect(phone.getByRole('heading', { level: 1 })).toBeFocused();
  await press('Tab');
  await press('Space');
  await press('Tab');
  await press('Enter');
  for (const title of ['Where do you go?', /^Where will /]) {
    await expect(phone.getByRole('heading', { name: title })).toBeFocused();
    await press('Tab');
    await press('ArrowDown');
    await press('Tab');
    await press('Tab');
    await press('Enter');
  }
  await expect(phone.getByRole('heading', { name: 'How sure are you' })).toBeFocused();
  await press('Tab');
  await press('Enter');
  await expect(phone.getByRole('heading', { name: 'Answer sent' })).toBeVisible();
  await expect(page.getByText('Everyone has answered.')).toBeVisible();
});

test('a phone that reloads keeps its seat, and a freed one can sit down again', async ({ page, browser }) => {
  const code = await openRoom(page);
  const phone = await sitDown(browser, code, 'Support', 'Vi');
  await phone.reload();
  await expect(phone.getByText('You are Support')).toBeVisible();
  await page.getByRole('button', { name: 'Free the Support seat' }).click();
  await expect(phone.getByRole('heading', { name: 'Your seat was freed' })).toBeVisible();
  await phone.getByRole('button', { name: 'Choose a seat' }).click();
  await expect(phone.getByRole('radio', { name: 'Support' })).toBeEnabled();
});

test('a wrong code says what to do', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Room code').fill('zzzzz');
  await page.getByRole('button', { name: 'Join the room' }).click();
  await expect(page.getByRole('alert')).toHaveText(
    'There is no room with that code. Check it with your coach.',
  );
});

test('every screen passes axe and fits a phone', async ({ page, browser }) => {
  await page.goto('/');
  await expectAccessible(page);
  const code = await openRoom(page);
  await expect(page.getByRole('img', { name: /QR code/ })).toBeVisible();
  await expectAccessible(page);

  const phone = await sitDown(browser, code, 'Jungle', 'Sam');
  const checkPhone = async () => {
    await expectAccessible(phone);
    const overflow = await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  };
  await checkPhone();
  await page.getByRole('button', { name: 'Fill empty seats' }).click();
  await page.getByRole('button', { name: 'Start the first scene' }).click();
  await expect(phone.getByRole('heading', { level: 1 })).toHaveText(
    'What do we do with the next 40 seconds?',
  );
  await checkPhone();
  await expectAccessible(page);
  await phone.getByRole('radio', { name: 'Set up and contest dragon' }).check();
  await phone.getByRole('button', { name: 'Next' }).click();
  await phone.getByRole('radio', { name: 'Dragon pit' }).check();
  await checkPhone();
  await page.getByRole('button', { name: 'Reveal without waiting' }).click();
  await expect(phone.getByText('Jungle did not answer.')).toBeVisible();
  await checkPhone();
  await expectAccessible(page);
});
