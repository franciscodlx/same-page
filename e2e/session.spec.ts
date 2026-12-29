import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, openRoom, sitDown } from './support';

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

  // The shared screen keeps the map beside the answers.
  await page.setViewportSize({ width: 1440, height: 900 });
  const [map, words] = await Promise.all(
    ['.reveal svg', '.reveal-text'].map((part) => page.locator(part).first().boundingBox()),
  );
  expect(words!.x).toBeGreaterThan(map!.x + map!.width);
  // A player may be on a laptop or a tablet: the map keeps its size there too.
  for (const width of [768, 1440]) {
    await top.setViewportSize({ width, height: 900 });
    const map = await top.locator('.reveal svg').first().boundingBox();
    expect(map?.width, `the map on a player's ${width} px screen`).toBeGreaterThan(300);
  }
});

test('one person can try a whole session with practice teammates', async ({ page }) => {
  await openRoom(page);
  await expect(page.getByRole('button', { name: 'Start the first scene' })).toBeDisabled();
  await page.getByRole('button', { name: 'Fill empty seats with practice teammates' }).click();
  await page.getByRole('button', { name: 'Start the first scene' }).click();
  for (let scene = 1; scene <= 5; scene++) {
    await expect(page.getByText(`Scene ${scene} of 5`)).toBeVisible();
    await page.getByRole('button', { name: 'Reveal the answers' }).click();
    if (scene < 5) await page.getByRole('button', { name: 'Next scene' }).click();
  }
  await page.getByRole('button', { name: 'End and see what to review' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Review 4 of 5 scenes, in this order');
  await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText('Behind, and they start Baron');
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
  await expect(page.getByRole('alert').filter({ hasText: /./ })).toHaveText(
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

test('the start page shows the whole time limit on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  // A closed select cuts its text without telling anyone: compare it with the width its longest option needs.
  const missing = await page.getByLabel('Time per scene').evaluate((select: HTMLSelectElement) => {
    const width = select.offsetWidth;
    select.style.width = 'max-content';
    select.style.justifySelf = 'start';
    return select.offsetWidth - width;
  });
  expect(missing).toBeLessThanOrEqual(0);
});
