import type { Page } from '@playwright/test';
import { admin, expect, logInAs, session, test } from './helpers';

// The backend is replaced by page.route(): each test decides what the API answers

const mockFormApi = async (page: Page): Promise<void> => {
  await logInAs(page, admin);
  await page.route('**/api/teacher', (route) => route.fulfill({ json: [session.teacher] }));
  await page.route('**/api/session', (route) => route.fulfill({ json: [] }));
};

test.describe('Session creation', () => {
  test.beforeEach(async ({ page }) => {
    await mockFormApi(page);
    await page.goto('/sessions/create');
    await page.getByLabel('Session Name').fill('Morning Flow');
    await page.getByLabel('Date').fill('2026-12-01');
    await page.getByLabel('Teacher').selectOption({ label: 'Kelly Smith' });
  });

  test('creates the session and goes back to the sessions list', async ({ page }) => {
    // Overrides the list route of mockFormApi: only the POST needs a different answer
    await page.route('**/api/session', (route) =>
      route.request().method() === 'POST' ? route.fulfill({ json: session }) : route.fallback()
    );

    await page.getByLabel('Description').fill('A gentle session to start the day');
    const request = page.waitForRequest((req) => req.method() === 'POST');
    await page.getByRole('button', { name: 'Create Session' }).click();

    expect((await request).postDataJSON()).toEqual({
      name: 'Morning Flow',
      date: '2026-12-01',
      description: 'A gentle session to start the day',
      teacherId: 1,
    });
    await expect(page).toHaveURL('/sessions');
  });

  test('shows an error when a required field is missing', async ({ page }) => {
    await page.getByRole('button', { name: 'Create Session' }).click();

    // The browser shows an error bubble on the empty field (its text depends on the browser language)
    await expect(page.getByLabel('Description')).not.toHaveJSProperty('validationMessage', '');
    await expect(page).toHaveURL('/sessions/create');
  });

  test('shows an error when the session cannot be saved', async ({ page }) => {
    await page.route('**/api/session', (route) =>
      route.request().method() === 'POST' ? route.fulfill({ status: 500, json: {} }) : route.fallback()
    );

    await page.getByLabel('Description').fill('A gentle session to start the day');
    await page.getByRole('button', { name: 'Create Session' }).click();

    await expect(page.getByText('Failed to save session')).toBeVisible();
  });
});

test.describe('Session update', () => {
  test.beforeEach(async ({ page }) => {
    await mockFormApi(page);
    await page.route('**/api/session/1', (route) => route.fulfill({ json: session }));
    await page.goto('/sessions/edit/1');
    await expect(page.getByLabel('Session Name')).toHaveValue('Morning Flow');
  });

  test('updates the session and goes back to the sessions list', async ({ page }) => {
    await page.getByLabel('Session Name').fill('Evening Flow');
    const request = page.waitForRequest((req) => req.method() === 'PUT');
    await page.getByRole('button', { name: 'Update Session' }).click();

    expect((await request).postDataJSON()).toMatchObject({ name: 'Evening Flow' });
    await expect(page).toHaveURL('/sessions');
  });

  test('shows an error when a required field is missing', async ({ page }) => {
    await page.getByLabel('Session Name').fill('');
    await page.getByRole('button', { name: 'Update Session' }).click();

    // The browser shows an error bubble on the empty field (its text depends on the browser language)
    await expect(page.getByLabel('Session Name')).not.toHaveJSProperty('validationMessage', '');
    await expect(page).toHaveURL('/sessions/edit/1');
  });
});
