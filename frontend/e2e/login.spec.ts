import { expect, logInAs, session, test, user } from './helpers';

// The backend is replaced by page.route(): each test decides what the API answers

test.describe('Login', () => {
  test('logs the user in and shows the sessions list', async ({ page }) => {
    await page.route('**/api/auth/login', (route) => route.fulfill({ json: user }));
    await page.route('**/api/session', (route) => route.fulfill({ json: [session] }));
    await page.goto('/login');

    await page.getByLabel('Email').fill('jane@test.com');
    await page.getByLabel('Password').fill('password123');
    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page).toHaveURL('/sessions');
    await expect(page.getByRole('heading', { name: 'Morning Flow' })).toBeVisible();
  });

  test('shows the backend error on wrong credentials', async ({ page }) => {
    await page.route('**/api/auth/login', (route) =>
      route.fulfill({ status: 401, json: { message: 'Invalid credentials' } })
    );
    await page.goto('/login');

    await page.getByLabel('Email').fill('jane@test.com');
    await page.getByLabel('Password').fill('wrong-password');
    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page.getByText('Invalid credentials')).toBeVisible();
    await expect(page).toHaveURL('/login');
  });

  test('shows an error when a required field is missing', async ({ page }) => {
    await page.goto('/login');

    await page.getByLabel('Email').fill('jane@test.com');
    await page.getByRole('button', { name: 'Login' }).click();

    // The browser shows an error bubble on the empty field (its text depends on the browser language)
    await expect(page.getByLabel('Password')).not.toHaveJSProperty('validationMessage', '');
    await expect(page).toHaveURL('/login');
  });

  test('redirects a visitor to the login page when opening a private page', async ({ page }) => {
    await page.goto('/sessions');

    await expect(page).toHaveURL('/login');
  });
});

test.describe('Logout', () => {
  test('logs the user out and goes back to the login page', async ({ page }) => {
    await logInAs(page, user);
    await page.route('**/api/session', (route) => route.fulfill({ json: [] }));
    await page.goto('/sessions');

    await page.getByRole('button', { name: 'Logout' }).click();

    await expect(page).toHaveURL('/login');
    await expect(page.getByRole('heading', { name: 'Login to Yoga Studio' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Logout' })).toHaveCount(0);
  });
});
