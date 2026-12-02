import { admin, expect, logInAs, session, test, user } from './helpers';

// The backend is replaced by page.route(): each test decides what the API answers

test.describe('Session detail', () => {
  test('shows the session information, without the delete button for a regular user', async ({ page }) => {
    await logInAs(page, user);
    await page.route('**/api/session/1', (route) => route.fulfill({ json: session }));
    await page.goto('/sessions/1');

    await expect(page.getByRole('heading', { name: 'Morning Flow' })).toBeVisible();
    await expect(page.getByText('Tuesday, December 1, 2026')).toBeVisible();
    await expect(page.getByText('Kelly Smith')).toBeVisible();
    await expect(page.getByText('A gentle session to start the day')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(0);
  });

  test('shows the edit and delete buttons to an admin', async ({ page }) => {
    await logInAs(page, admin);
    await page.route('**/api/session/1', (route) => route.fulfill({ json: session }));
    await page.goto('/sessions/1');

    await expect(page.getByRole('button', { name: 'Delete' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit' })).toBeVisible();
  });

  test('deletes the session and goes back to the sessions list', async ({ page }) => {
    await logInAs(page, admin);
    await page.route('**/api/session/1', (route) =>
      route.fulfill({ json: route.request().method() === 'DELETE' ? { message: 'Session deleted' } : session })
    );
    await page.route('**/api/session', (route) => route.fulfill({ json: [] }));
    await page.goto('/sessions/1');

    page.on('dialog', (dialog) => dialog.accept()); // confirms the deletion
    await page.getByRole('button', { name: 'Delete' }).click();

    await expect(page).toHaveURL('/sessions');
    await expect(page.getByText('No sessions available')).toBeVisible();
  });

  test('lets a regular user join then leave the session', async ({ page }) => {
    let participants: number[] = [];
    await logInAs(page, user);
    await page.route('**/api/session/1', (route) => route.fulfill({ json: { ...session, users: participants } }));
    await page.route('**/api/session/1/participate/1', (route) => {
      participants = route.request().method() === 'POST' ? [user.id] : [];
      return route.fulfill({ json: {} });
    });
    await page.goto('/sessions/1');

    await page.getByRole('button', { name: 'Join Session' }).click();
    await page.getByRole('button', { name: 'Leave Session' }).click();

    await expect(page.getByRole('button', { name: 'Join Session' })).toBeVisible();
  });

  test('shows an error when the session cannot be loaded', async ({ page }) => {
    await logInAs(page, user);
    await page.route('**/api/session/1', (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/sessions/1');

    await expect(page.getByText('Failed to load session details')).toBeVisible();
  });
});
