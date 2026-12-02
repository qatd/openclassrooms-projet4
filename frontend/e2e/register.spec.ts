import { expect, session, test, user } from './helpers';

// The backend is replaced by page.route(): each test decides what the API answers

test.describe('Register', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('First Name').fill('Jane');
    await page.getByLabel('Last Name').fill('Doe');
    await page.getByLabel('Email').fill('jane@test.com');
  });

  test('creates the account and shows the sessions list', async ({ page }) => {
    await page.route('**/api/auth/register', (route) => route.fulfill({ json: user }));
    await page.route('**/api/session', (route) => route.fulfill({ json: [session] }));

    await page.getByLabel('Password').fill('password123');
    await page.getByRole('button', { name: 'Register' }).click();

    await expect(page).toHaveURL('/sessions');
    await expect(page.getByRole('heading', { name: 'Morning Flow' })).toBeVisible();
  });

  test('shows the backend error when the account cannot be created', async ({ page }) => {
    await page.route('**/api/auth/register', (route) =>
      route.fulfill({ status: 400, json: { message: 'Email already exists' } })
    );

    await page.getByLabel('Password').fill('password123');
    await page.getByRole('button', { name: 'Register' }).click();

    await expect(page.getByText('Email already exists')).toBeVisible();
    await expect(page).toHaveURL('/register');
  });

  test('shows an error when a required field is missing', async ({ page }) => {
    await page.getByRole('button', { name: 'Register' }).click();

    // The browser shows an error bubble on the empty field (its text depends on the browser language)
    await expect(page.getByLabel('Password')).not.toHaveJSProperty('validationMessage', '');
    await expect(page).toHaveURL('/register');
  });
});
