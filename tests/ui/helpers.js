import { expect } from '@playwright/test';
export const project = { id: '10000000-0000-4000-8000-000000000001', name: 'QA Project', projectCode: 'QA', location: 'Test Site', description: '', status: 'active', memberRole: 'contractor', itemCount: 0 };
export async function clickAndCheck(page, info, name, button, check) {
  await expect(button).toBeVisible();
  await expect(button).toBeEnabled();
  const safeName = name.replace(/[^a-z0-9]+/gi, '-');
  await info.attach(`${safeName}-before`, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
  await button.click();
  await check();
  await info.attach(`${safeName}-after`, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
}
export async function mockApp(page, role = 'contractor', { signedIn = true, projects = [project], dataOverrides = {} } = {}) {
  const user = { id: 'qa-user', fullName: 'QA User', username: 'qa', email: 'qa@example.test', role, isActive: true };
  const session = { accessToken: 'fixture-access', refreshToken: 'fixture-refresh', user };
  let rows = structuredClone(projects);
  const requests = [];
  await page.addInitScript(({ session, signedIn }) => {
    if (signedIn) localStorage.setItem('orbix-auth', JSON.stringify({ state: { ...session, role: session.user.role }, version: 0 }));
  }, { session, signedIn });
  await page.route('**/api/v1/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api/v1', '');
    requests.push({ path, method: request.method(), headers: request.headers(), body: request.postDataJSON() });
    let data = { items: [], batches: [], payments: [], alerts: [], slots: [], suppliers: [], users: [], logs: [], notifications: [], unreadCount: 0, total: 0, pagination: { total: 0, page: 1, totalPages: 1 } };
    if (path === '/auth/login' || path === '/auth/register') data = session;
    else if (path === '/auth/me') data = { user };
    else if (path === '/projects' && request.method() === 'POST') {
      const created = { ...project, ...request.postDataJSON(), id: '10000000-0000-4000-8000-000000000002' };
      rows.push(created); data = { project: created };
    } else if (path === '/projects') data = { projects: rows };
    else if (path.startsWith('/projects/') && request.method() === 'PUT') {
      const id = path.split('/')[2];
      rows = rows.map(row => row.id === id ? { ...row, ...request.postDataJSON() } : row);
      data = { project: rows.find(row => row.id === id) };
    }
    data = { ...data, ...dataOverrides };
    await route.fulfill({ json: { success: true, data } });
  });
  return { requests, session };
}
