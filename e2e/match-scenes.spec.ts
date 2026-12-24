import { devices, expect, test } from '@playwright/test';
import { expectAccessible, openRoom, sitDown } from './support';

/** The second server plays scenes built from an invented feed where the team was on red side. */
test.use({ baseURL: 'http://localhost:7368' });

const MIRRORED = 'Your team played red side. Map mirrored so your base is bottom left.';
const SPECTATOR = 'Spectator view: players in the match did not see all of this.';

test('a red side scene says the map is mirrored, on the coach view and on phones', async ({
  page,
  browser,
}) => {
  const code = await openRoom(page, 'No time limit');
  const phone = await sitDown(browser, code, 'Top', 'Ana', 'http://localhost:7368');
  await page.getByRole('button', { name: 'Fill empty seats' }).click();
  await page.getByRole('button', { name: 'Start the first scene' }).click();

  const both = [page, phone];
  for (const screen of both) {
    await expect(screen.getByText(MIRRORED)).toBeVisible();
    await expect(screen.getByText(SPECTATOR)).toBeVisible();
    await expect(screen.getByText('Last seen')).toHaveCount(0);
    await expect(screen.getByText('Granite Owls')).toHaveCount(0);
    await expectAccessible(screen);
  }

  await phone.getByRole('radio', { name: /^Give .* take something elsewhere$/ }).check();
  await phone.getByRole('button', { name: 'Next' }).click();
  await expect(phone.getByRole('heading', { name: 'Where do you go?' })).toBeVisible();
  await expect(phone.getByText(MIRRORED)).toBeVisible();
  await expectAccessible(phone);
  const overflow = await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  await page.getByRole('button', { name: 'Reveal without waiting' }).click();
  for (const screen of both) {
    await expect(screen.getByText(/^Harbor Foxes vs Granite Owls, game 1\./)).toBeVisible();
    await expect(screen.getByText(MIRRORED)).toBeVisible();
    await expectAccessible(screen);
  }
});

test('real evidence is not called fictional, and few series come with a warning', async ({ page }) => {
  await page.goto('/setup');
  await page
    .getByLabel('Opponent')
    .selectOption({ label: 'Granite Owls: 4 scenes from 2 games in 2 series' });
  await expect(page.getByText('Few matches: treat this as practice, not as a pattern.')).toBeVisible();
  await expect(page.getByText('Fictional')).toHaveCount(0);
  await expect(page.getByText('Harbor')).toHaveCount(0);
});

test('a scene without a mirrored map does not mention it', async ({ browser }) => {
  const context = await browser.newContext({
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:7369',
  });
  const page = await context.newPage();
  await openRoom(page);
  await page.getByRole('button', { name: 'Fill empty seats' }).click();
  await page.getByRole('button', { name: 'Start the first scene' }).click();
  await expect(page.getByText('Last seen', { exact: true })).toBeVisible();
  await expect(page.getByText(MIRRORED)).toHaveCount(0);
  await expect(page.getByText(SPECTATOR)).toHaveCount(0);
});
