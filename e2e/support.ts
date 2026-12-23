import AxeBuilder from '@axe-core/playwright';
import { devices, expect, type Browser, type Page } from '@playwright/test';

export async function expectAccessible(page: Page) {
  // Colours are judged once nothing is moving.
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' ')}`)).toEqual([]);
}

export async function openRoom(page: Page, time = '45 seconds'): Promise<string> {
  await page.goto('/');
  await page.getByLabel('Time per scene').selectOption(time);
  await page.getByRole('button', { name: 'Open a room' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Room');
  return page.url().split('/').at(-1)!;
}

export async function sitDown(
  browser: Browser,
  code: string,
  role: string,
  name: string,
  base = 'http://localhost:7369',
): Promise<Page> {
  const context = await browser.newContext({ ...devices['Pixel 7'], baseURL: base });
  const phone = await context.newPage();
  await phone.goto(`/play/${code}`);
  await phone.getByLabel('Your name or nickname').fill(name);
  await phone.getByRole('radio', { name: role }).check();
  await phone.getByRole('button', { name: 'Take my seat' }).click();
  await expect(phone.getByRole('heading', { name: 'You are in' })).toBeVisible();
  return phone;
}
