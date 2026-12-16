import { test, expect } from '@playwright/test';
import { clickAndCheck } from './helpers.js';
for (const role of ['contractor', 'customer']) {
  test(`live ${role} login and role display`, async ({ page }, info) => {
    const prefix = role.toUpperCase();
    test.skip(!process.env.LOGIN_URL || !process.env[`${prefix}_EMAIL`] || !process.env[`${prefix}_PASSWORD`], '[LOGIN_URL] and role credentials must be supplied through environment variables.');
    await page.goto(process.env.LOGIN_URL);
    await page.getByRole('radio', { name: role === 'contractor' ? 'Contractor' : 'Customer', exact: true }).click();
    await page.getByLabel('Email', { exact: true }).fill(process.env[`${prefix}_EMAIL`]);
    await page.getByLabel('Password', { exact: true }).fill(process.env[`${prefix}_PASSWORD`]);
    // Capture login after submission to avoid storing typed credentials in screenshots.
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/projects|dashboard/);
    await clickAndCheck(page, info, 'profile', page.getByRole('button', { name: 'Open profile' }), async () => {
      await expect(page.getByRole('menu', { name: 'Profile' }).getByText(role === 'contractor' ? 'Contractor' : 'Customer', { exact: true })).toBeVisible();
    });
    await page.getByRole('menu', { name: 'Profile' }).getByRole('button', { name: 'Log out' }).click();
  });
}
