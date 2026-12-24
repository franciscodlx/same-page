import { devices, expect, test, type Page } from '@playwright/test';
import { expectAccessible, sitDown } from './support';

const FICTIONAL = 'Fictional teams, sample data';

async function press(page: Page, name: string | RegExp) {
  await expect(page.getByRole('button', { name })).toBeEnabled();
  await page.getByRole('button', { name }).focus();
  await page.keyboard.press('Enter');
}

test('a coach picks an opponent, swaps a scene, plays and finds the session again, keyboard only', async ({
  page,
  browser,
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Choose opponent and scenes' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Choose the moments' })).toBeFocused();
  await expect(page.getByText('Prepare this before your players can see the screen.')).toBeVisible();

  // Tab reaches the first control, and typing chooses in a native select.
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Opponent')).toBeFocused();
  await page.keyboard.type('Granite');
  await expect(page.getByLabel('Opponent')).toHaveValue('practice-owls');
  await expect(page.getByText('Granite Owls: 6 scenes from 6 games in 5 series. Fictional')).not.toHaveCount(
    0,
  );

  const picks = page.getByRole('list').getByRole('listitem');
  await expect(picks).toHaveCount(5);
  const last = page.getByRole('button', { name: /^Swap scene 5/ });
  await expect(last).toHaveAccessibleName(/Behind, and they start Baron/);
  await last.focus();
  await page.keyboard.press('Enter');
  await expect(last).toHaveAccessibleName(/They play for their third dragon/);
  await expect(last).toBeFocused();
  await expect(page.getByText('Scene 5 is now They play for their third dragon, 21:40.')).toBeVisible();
  for (const scene of ['1', '1', '1']) await press(page, new RegExp(`^Remove scene ${scene}`));
  await expect(page.getByRole('heading', { name: '2 of 5 scenes chosen' })).toBeFocused();
  await press(page, 'Open the room');

  // The lobby is on the shared screen: how many scenes there are, and nothing about them.
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Room');
  await expect(page.getByText(`Preparing for Granite Owls. ${FICTIONAL}`)).toBeVisible();
  const code = page.url().split('/').at(-1)!;
  const phone = await sitDown(browser, code, 'Top', 'Ana');
  for (const screen of [page, phone])
    for (const title of ['Side lane advantage', 'They play for their third dragon'])
      await expect(screen.getByText(title)).toHaveCount(0);
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Choose the moments');
  await page.goForward();

  await press(page, 'Fill empty seats with practice teammates');
  await press(page, 'Start the first scene');
  await expect(page.getByText('Scene 1 of 2')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Side lane advantage' })).toBeVisible();
  await press(page, 'Reveal without waiting');
  await press(page, 'Next scene');
  await expect(page.getByRole('heading', { name: 'They play for their third dragon' })).toBeVisible();
  await press(page, 'Reveal without waiting');
  await press(page, 'End and see what to review');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^(Review|Same page)/);
  const order = await page.getByRole('heading', { level: 2 }).allTextContents();
  expect(order).toHaveLength(2);

  await page.getByRole('link', { name: 'Past sessions' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Past sessions' })).toBeFocused();
  await expect(page.getByText(FICTIONAL)).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('link', { name: /Granite Owls$/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Review');
  expect(await page.getByRole('heading', { level: 2 }).allTextContents()).toEqual(order);
  await expectAccessible(page);

  // Another browser has the code and still gets nothing.
  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto('http://localhost:7369/sessions');
  await expect(stranger.getByText('There are no finished sessions in this browser yet.')).toBeVisible();
});

for (const [name, device] of [
  ['desktop', devices['Desktop Chrome']],
  ['phone', devices['Pixel 7']],
] as const)
  test(`the setup and past sessions screens pass axe and fit, on ${name}`, async ({ browser }) => {
    const page = await (await browser.newContext({ ...device, baseURL: 'http://localhost:7369' })).newPage();
    const check = async () => {
      await expectAccessible(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    };
    await page.goto('/setup');
    await expect(page.getByText('5 of 5 scenes chosen')).toBeVisible();
    await check();

    // Every count on the screen says that the teams are invented.
    await page.getByLabel('Opponent').selectOption('practice-herons');
    await expect(page.getByText('Few matches: treat this as practice, not as a pattern.')).toBeVisible();
    const counts = page.getByText(/\d+ scenes? from \d+ games?/);
    expect(await counts.count()).toBeGreaterThan(5);
    for (const text of await counts.allTextContents()) expect(text).toContain(FICTIONAL);
    await page.getByRole('button', { name: /^Remove scene 1/ }).click();
    await expect(page.getByRole('button', { name: 'Add a scene' })).toBeVisible();
    await check();
    await page.goto('/sessions');
    await expect(page.getByRole('heading', { name: 'Past sessions' })).toBeVisible();
    await check();
  });
