import { devices, expect, test, type Page } from '@playwright/test';
import { expectAccessible } from './support';

const PLAYED = /^Played on .+ Your players know how it ended\.$/;

/** Plays what is on the setup screen with practice teammates, up to the review. */
async function play(page: Page) {
  await page.getByRole('button', { name: 'Open the room' }).click();
  await page.getByRole('button', { name: 'Fill empty seats with practice teammates' }).click();
  await page.getByRole('button', { name: 'Start the first scene' }).click();
  const next = page.getByRole('button', { name: 'Next scene' });
  const end = page.getByRole('button', { name: 'End and see what to review' });
  for (;;) {
    await page.getByRole('button', { name: /^Reveal/ }).click();
    await expect(end).toBeVisible();
    if (!(await next.isVisible())) break;
    await next.click();
  }
  await end.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^(Review|Same page)/);
}

for (const [name, device] of [
  ['desktop', devices['Desktop Chrome']],
  ['phone', devices['Pixel 7']],
] as const)
  test(`a review leads to a follow-up, and both sessions end up side by side, on ${name}`, async ({
    browser,
  }) => {
    const page = await (await browser.newContext({ ...device, baseURL: 'http://localhost:7369' })).newPage();
    const check = async () => {
      await expectAccessible(page);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
    };
    await page.goto('/setup?opponent=practice-owls&objective=dragon');
    await expect(page.getByLabel('Objective')).toHaveValue('dragon');
    await expect(page.getByText('3 of 5 scenes chosen')).toBeVisible();
    await expect(page.getByText(PLAYED)).toHaveCount(0);
    await page
      .getByRole('button', { name: /^Remove scene/ })
      .first()
      .click();
    const titles = await page.getByRole('heading', { level: 3 }).allTextContents();
    expect(titles).toHaveLength(2);
    await play(page);

    await page.goto('/sessions');
    await expect(page.getByText('Play the same objective in two sessions')).toBeVisible();
    await expect(page.getByRole('table')).toHaveCount(0);
    await page.getByRole('link', { name: /Granite Owls$/ }).click();

    // The scene nobody has seen comes first; the others say that they are not new.
    await page.getByRole('link', { name: 'Prepare more Dragon scenes' }).click();
    await expect(page.getByLabel('Opponent')).toHaveValue('practice-owls');
    await expect(page.getByLabel('Objective')).toHaveValue('dragon');
    const scenes = page.getByRole('list').getByRole('listitem');
    await expect(scenes).toHaveCount(3);
    expect(titles).not.toContain(await scenes.first().getByRole('heading').textContent());
    await expect(scenes.first().getByText(PLAYED)).toHaveCount(0);
    await expect(page.getByText(PLAYED)).toHaveCount(2);
    await check();
    await play(page);
    await check();

    await page.getByRole('link', { name: 'Past sessions' }).click();
    const table = page.getByRole('table', { name: 'Dragon, oldest session first' });
    const rows = table.getByRole('row');
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(1).getByRole('img')).toHaveCount(2);
    await expect(rows.nth(1)).not.toContainText('played before');
    await expect(rows.nth(2).getByRole('img')).toHaveCount(3);
    await expect(rows.nth(2)).toContainText('2 of 3 played before, so the players knew how it ended.');
    await expect(table.getByText('With practice teammates: this is not your team’s result.')).toHaveCount(2);
    await expect(
      page.getByText(/^Same page on \d of 2 in the first session, \d of 3 in the latest\.$/),
    ).toBeVisible();
    await expect(page.getByText('Few scenes: treat this as a hint, not as a trend.')).toBeVisible();
    await check();

    // Taking one back takes two steps, and the comparison goes with it.
    await rows.nth(1).getByRole('link').click();
    await page.getByText('Delete this session').click();
    await check();
    await page.getByRole('button', { name: 'Delete for good' }).click();
    await expect(page.getByRole('heading', { name: 'Past sessions' })).toBeVisible();
    await expect(page.getByRole('table')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Granite Owls$/ })).toHaveCount(1);
    await expect(page.getByText('This server keeps nicknames and answers')).toBeVisible();
  });

test('a link to an opponent the library no longer has still opens the setup screen', async ({ page }) => {
  await page.goto('/setup?opponent=gone&objective=elder');
  await expect(page.getByText('5 of 5 scenes chosen')).toBeVisible();
  await expect(page.getByLabel('Opponent')).toHaveValue('');
  await expect(page.getByLabel('Objective')).toHaveValue('');
});
