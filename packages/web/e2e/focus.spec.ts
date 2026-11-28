import { test, expect } from './fixtures';

test.describe('focus management', () => {
  test('moves focus to the result after creating and opening a secret', async ({ page }) => {
    await page.goto('/new');
    await page.getByLabel('Secret content').fill(`playwright-focus-${Date.now()}`);
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('heading', { name: 'Secret Created!' })).toBeFocused();

    await page.getByRole('button', { name: 'Show secret URL' }).first().click();
    const combinedUrl = await page.locator('#combined-url').inputValue();

    await page.goto(combinedUrl);
    await expect(
      page.getByRole('heading', { name: 'Someone shared a secret with you' }),
    ).toBeFocused();
  });

});
