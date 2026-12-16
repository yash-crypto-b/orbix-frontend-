import { test, expect } from '@playwright/test';
import { mockApp, clickAndCheck, project } from './helpers.js';

for (const role of ['contractor', 'customer']) {
  test(`${role} login, profile and logout`, async ({ page }, info) => {
    const { requests } = await mockApp(page, role, { signedIn: false });
    await page.goto('/');
    await clickAndCheck(page, info, 'password-toggle', page.getByRole('button', { name: 'Toggle password visibility' }), async () => {
      await expect(page.locator('input').filter({ hasNot: page.locator('[type="email"]') }).last()).toHaveAttribute('type', 'text');
    });
    await clickAndCheck(page, info, 'role-selector', page.getByRole('radio', { name: role === 'contractor' ? 'Contractor' : 'Customer', exact: true }), async () => {
      await expect(page.getByRole('radio', { name: role === 'contractor' ? 'Contractor' : 'Customer', exact: true })).toHaveAttribute('aria-checked', 'true');
    });
    await page.getByLabel('Email', { exact: true }).fill('qa@example.test');
    await page.getByLabel('Password', { exact: true }).fill('fixture-only-password');
    await clickAndCheck(page, info, 'login', page.locator('button[type="submit"]'), async () => {
      await expect(page).toHaveURL(/projects|dashboard/);
      expect(requests.find(row => row.path === '/auth/login').body.role).toBe(role);
    });
    await clickAndCheck(page, info, 'profile', page.getByRole('button', { name: 'Open profile' }), async () => {
      await expect(page.getByRole('menu', { name: 'Profile' }).getByText(role === 'contractor' ? 'Contractor' : 'Customer', { exact: true })).toBeVisible();
    });
    await clickAndCheck(page, info, 'logout', page.getByRole('menu', { name: 'Profile' }).getByRole('button', { name: 'Log out', exact: true }), async () => {
      await expect(page).toHaveURL(/\/$/);
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('orbix-auth')).state.accessToken)).toBeNull();
    });
  });
}

test('contractor create, name, edit and project-scoped requests', async ({ page }, info) => {
  const { requests } = await mockApp(page);
  await page.goto('/projects');
  await clickAndCheck(page, info, 'create-sidebar', page.locator('.sidebar').getByRole('button', { name: 'Create New Project' }), async () => {
    await expect(page.getByRole('dialog', { name: 'Create new project' })).toBeVisible();
  });
  await page.getByLabel('Project Name').fill('QA New Project');
  await clickAndCheck(page, info, 'save-new-project', page.getByRole('button', { name: 'Create Project', exact: true }), async () => {
    await expect(page).toHaveURL(/dashboard/);
    await expect(page.locator('.switcher__name')).toHaveText('QA New Project');
  });
  await expect.poll(() => requests.filter(row => row.path.includes('summary')).length).toBeGreaterThan(0);
  expect(requests.filter(row => row.path.includes('summary')).every(row => row.headers['x-project-id']?.endsWith('0002'))).toBeTruthy();
  await page.goto('/projects');
  const card = page.getByTestId('project-card').filter({ hasText: 'QA New Project' });
  await clickAndCheck(page, info, 'edit-project', card.getByRole('button', { name: 'Edit Project' }), async () => {
    await expect(page.getByRole('dialog', { name: 'Edit project' })).toBeVisible();
  });
  await page.getByLabel('Project Name').fill('QA Renamed Project');
  await clickAndCheck(page, info, 'save-project', page.getByRole('button', { name: 'Save Changes' }), async () => {
    await expect(page.getByRole('heading', { name: 'QA Renamed Project' })).toBeVisible();
    await expect(page.locator('.switcher__name')).toHaveText('QA Renamed Project');
  });
});

test('customer cannot create; archived project cannot open', async ({ page }) => {
  await mockApp(page, 'customer', { projects: [{ ...project, memberRole: 'customer', status: 'archived' }] });
  await page.goto('/projects');
  await expect(page.getByRole('button', { name: 'Create New Project' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Edit Project' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Archived', exact: true })).toBeDisabled();
});

test('modal cancel and close preserve project data', async ({ page }, info) => {
  await mockApp(page); await page.goto('/projects');
  for (const name of ['Cancel', 'Close']) {
    await page.locator('.sidebar').getByRole('button', { name: 'Create New Project' }).click();
    await clickAndCheck(page, info, name, page.getByRole('dialog').getByRole('button', { name, exact: true }), async () => {
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });
  }
});

for (const [name, path] of [['Dashboard', '/dashboard'], ['Financials', '/financials'], ['Inventory', '/inventory'], ['Batches', '/inventory/batches'], ['Receive Stock', '/inventory/receive'], ['Scan QR', '/inventory/scan'], ['FIFO Queue', '/inventory/fifo'], ['Used Items', '/inventory/used'], ['Label Sheets', '/inventory/labels'], ['Warehouse', '/warehouse'], ['Slot Map', '/warehouse/map'], ['Restock Alerts', '/restock'], ['Payments', '/payments'], ['Reports', '/reports'], ['Suppliers', '/warehouse/suppliers'], ['Notifications', '/notifications'], ['Preferences', '/notification-preferences'], ['Users', '/admin/users'], ['Email Logs', '/admin/email-logs'], ['Audit Logs', '/admin/audit-logs']]) {
  test(`navigation: ${name}`, async ({ page }, info) => {
    await mockApp(page); await page.goto('/projects');
    await page.getByTestId('project-card').getByRole('button', { name: 'Open Project' }).click();
    await clickAndCheck(page, info, name, page.locator('.sidebar').getByRole('link', { name, exact: true }), async () => {
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.locator('.app-content')).not.toBeEmpty();
    });
  });
}

test('theme, notifications and restock topbar actions', async ({ page }, info) => {
  await mockApp(page); await page.goto('/projects');
  const theme = await page.locator('html').getAttribute('data-theme');
  await clickAndCheck(page, info, 'theme', page.getByRole('button', { name: /Switch to .* theme/ }), async () => {
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', theme);
  });
  await clickAndCheck(page, info, 'notifications', page.getByRole('button', { name: '0 unread notifications' }), async () => {
    await expect(page.getByRole('menu', { name: 'Notifications' })).toBeVisible();
  });
  await page.getByRole('button', { name: '0 unread notifications' }).click();
  await page.getByTestId('project-card').getByRole('button', { name: 'Open Project' }).click();
  await clickAndCheck(page, info, 'restock-shortcut', page.getByRole('button', { name: '0 active restock alerts' }), async () => {
    await expect(page).toHaveURL(/restock$/);
  });
});

for (const [path, name] of [['/inventory', 'New SKU'], ['/restock', 'Add Alert'], ['/payments', 'Add Payment'], ['/warehouse/suppliers', 'Add Supplier']]) {
  test(`modal buttons: ${name}`, async ({ page }, info) => {
    await mockApp(page); await page.goto('/projects');
    await page.getByTestId('project-card').getByRole('button', { name: 'Open Project' }).click();
    await page.goto(path);
    await clickAndCheck(page, info, name, page.getByRole('button', { name, exact: true }), async () => {
      await expect(page.locator('.modal')).toBeVisible();
    });
    await clickAndCheck(page, info, 'cancel', page.locator('.modal').getByRole('button', { name: 'Cancel' }), async () => {
      await expect(page.locator('.modal')).toHaveCount(0);
    });
  });
}

test('selected contractor session opens contractor features for a legacy account', async ({ page }, info) => {
  const { requests } = await mockApp(page, 'contractor', { signedIn: false });
  await page.goto('/');
  await page.getByRole('radio', { name: 'Contractor', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).fill('qa@example.test');
  await page.getByLabel('Password', { exact: true }).fill('fixture-only-password');
  await clickAndCheck(page, info, 'selected-contractor-login', page.locator('button[type="submit"]'), async () => {
    await expect(page).toHaveURL(/projects/);
    expect(requests.find(row => row.path === '/auth/login').body.role).toBe('contractor');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('orbix-auth')).state.role)).toBe('contractor');
    await expect(page.locator('.sidebar').getByRole('button', { name: 'Create New Project' })).toBeVisible();
  });
});

test('landing auth tabs, signup entry points and password recovery', async ({ page }, info) => {
  await mockApp(page, 'contractor', { signedIn: false }); await page.goto('/');
  await clickAndCheck(page, info, 'forgot-password', page.getByRole('button', { name: 'Forgot password?' }), async () => {
    await expect(page.getByText('Password recovery is handled by your workspace administrator.')).toBeVisible();
  });
  await clickAndCheck(page, info, 'signup-tab', page.getByRole('tab', { name: 'Create Account' }), async () => {
    await expect(page.getByLabel('Full Name')).toBeVisible();
  });
  await clickAndCheck(page, info, 'login-tab', page.getByRole('tab', { name: 'Log In' }), async () => {
    await expect(page.getByLabel('Full Name')).toHaveCount(0);
  });
  const entries = page.getByRole('button', { name: 'Create account', exact: true });
  await clickAndCheck(page, info, 'navbar-signup', entries.first(), async () => {
    await expect(page.getByLabel('Full Name')).toBeVisible();
  });
});

for (const [name, destination] of [['Transfer', '/inventory/batches'], ['Print QR', '/inventory/labels']]) {
  test(`warehouse action: ${name}`, async ({ page }, info) => {
    await mockApp(page, 'contractor', { dataOverrides: { batches: [{ id: 'qa-batch', itemId: { name: 'QA Item', sku: 'QA-1' }, location: 'QA Zone', quantity: 10, remainingQuantity: 10 }] } });
    await page.goto('/projects'); await page.getByTestId('project-card').getByRole('button', { name: 'Open Project' }).click();
    await page.goto('/warehouse');
    await clickAndCheck(page, info, name, page.getByRole('button', { name, exact: true }), async () => {
      await expect(page).toHaveURL(new RegExp(`${destination}$`));
    });
  });
}

test('sidebar logout is reachable at a short viewport', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 720 });
  await mockApp(page); await page.goto('/projects');
  await clickAndCheck(page, info, 'sidebar-logout', page.locator('.sidebar').getByRole('button', { name: 'Log out' }), async () => {
    await expect(page).toHaveURL(/\/$/);
  });
});

test('visual baseline: projects and create modal', async ({ page }, info) => {
  await mockApp(page); await page.goto('/projects');
  await expect(page.getByTestId('project-card')).toBeVisible();
  await expect(page).toHaveScreenshot('projects-before.png', { animations: 'disabled' });
  await clickAndCheck(page, info, 'visual-create', page.locator('.sidebar').getByRole('button', { name: 'Create New Project' }), async () => {
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page).toHaveScreenshot('projects-modal-after.png', { animations: 'disabled' });
  });
});
