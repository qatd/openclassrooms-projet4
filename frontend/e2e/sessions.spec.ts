import { admin, expect, logInAs, session, test, user } from './helpers';

// The backend is replaced by page.route(): each test decides what the API answers

test.describe('Sessions list', () => {
  test('shows the sessions, without the admin buttons for a regular user', async ({ page }) => {
    await logInAs(page, user);
    await page.route('**/api/session', (route) => route.fulfill({ json: [session] }));
    await page.goto('/sessions');

    await expect(page.getByRole('heading', { name: 'Morning Flow' })).toBeVisible();
    await expect(page.getByText('Teacher: Kelly Smith')).toBeVisible();
    await expect(page.getByText('A gentle session to start the day')).toBeVisible();
    await expect(page.getByRole('link', { name: 'View Details' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Create Session' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(0);
  });

  test('shows the create and delete buttons to an admin', async ({ page }) => {
    await logInAs(page, admin);
    await page.route('**/api/session', (route) => route.fulfill({ json: [session] }));
    await page.goto('/sessions');

    await expect(page.getByRole('button', { name: 'Delete' })).toBeVisible();
    // One link in the navbar, one in the page header
    await expect(page.getByRole('link', { name: 'Create Session' })).toHaveCount(2);
  });

  test('deletes a session from the list', async ({ page }) => {
    let sessions = [session];
    await logInAs(page, admin);
    await page.route('**/api/session', (route) => route.fulfill({ json: sessions }));
    await page.route('**/api/session/1', (route) => {
      sessions = [];
      return route.fulfill({ json: { message: 'Session deleted' } });
    });
    await page.goto('/sessions');

    page.on('dialog', (dialog) => dialog.accept()); // confirms the deletion
    await page.getByRole('button', { name: 'Delete' }).click();

    await expect(page.getByText('No sessions available')).toBeVisible();
  });

  test('shows an error when the sessions cannot be loaded', async ({ page }) => {
    await logInAs(page, user);
    await page.route('**/api/session', (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/sessions');

    await expect(page.getByText('Failed to load sessions')).toBeVisible();
  });
});
