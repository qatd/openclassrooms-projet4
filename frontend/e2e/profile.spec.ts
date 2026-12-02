import { expect, logInAs, test, user, userInfo } from './helpers';

// The backend is replaced by page.route(): each test decides what the API answers

test.describe('Profile', () => {
  test.beforeEach(async ({ page }) => {
    await logInAs(page, user);
  });

  test('shows the user information', async ({ page }) => {
    await page.route('**/api/user/1', (route) => route.fulfill({ json: userInfo }));
    await page.goto('/profile');

    await expect(page.getByText('Jane', { exact: true })).toBeVisible();
    await expect(page.getByText('Doe', { exact: true })).toBeVisible();
    await expect(page.getByText('jane@test.com')).toBeVisible();
    await expect(page.getByText('User', { exact: true })).toBeVisible();
    await expect(page.getByText('January 15, 2026')).toBeVisible();
  });

  test('deletes the account and goes back to the login page', async ({ page }) => {
    await page.route('**/api/user/1', (route) =>
      route.fulfill({ json: route.request().method() === 'DELETE' ? { message: 'User deleted' } : userInfo })
    );
    await page.goto('/profile');

    page.on('dialog', (dialog) => dialog.accept()); // confirms the deletion
    await page.getByRole('button', { name: 'Delete Account' }).click();

    await expect(page).toHaveURL('/login');
  });

  test('shows an error when the profile cannot be loaded', async ({ page }) => {
    await page.route('**/api/user/1', (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/profile');

    await expect(page.getByText('Failed to load user information')).toBeVisible();
  });
});
