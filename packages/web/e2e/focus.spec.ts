import { test, expect } from './fixtures';
import { createTextSecret } from './helpers';

test.describe('focus and link handling', () => {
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

  test('asks for the password when ?p=true was stripped from the link', async ({ page }) => {
    const secret = `playwright-stripped-${Date.now()}`;
    const password = `pw-${Date.now()}`;
    const combinedUrl = await createTextSecret(page, secret, { password });

    const stripped = new URL(combinedUrl);
    stripped.search = '';
    await page.goto('/new');
    await page.goto(stripped.toString());
    await expect(page.getByRole('heading', { name: 'Enter Password' })).toBeVisible();

    await page.locator('#secret-password').fill(password);
    await page.getByRole('button', { name: 'Unlock secret' }).click();
    await expect(page.getByLabel('Secret content')).toHaveText(secret);
  });
});
