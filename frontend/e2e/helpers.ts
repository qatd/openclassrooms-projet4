import { test as base, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import type { AuthResponse, Session, User } from '../src/types';

declare global {
  interface Window {
    __coverage__?: unknown; // coverage counters added by vite-plugin-istanbul
  }
}

// Playwright's `test`, plus saving the page code coverage after each test (read by nyc)
export const test = base.extend({
  page: async ({ page }, use, testInfo) => {
    await use(page);
    const coverage = await page.evaluate(() => window.__coverage__);
    if (coverage) {
      await mkdir('.nyc_output', { recursive: true });
      await writeFile(`.nyc_output/${testInfo.testId}.json`, JSON.stringify(coverage));
    }
  },
});

export { expect } from '@playwright/test';

export const user: AuthResponse = {
  id: 1,
  email: 'jane@test.com',
  firstName: 'Jane',
  lastName: 'Doe',
  admin: false,
  token: 'fake-token',
};

export const admin: AuthResponse = { ...user, admin: true };

export const userInfo: User = {
  id: 1,
  email: 'jane@test.com',
  firstName: 'Jane',
  lastName: 'Doe',
  admin: false,
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-15T10:00:00.000Z',
};

export const session: Session = {
  id: 1,
  name: 'Morning Flow',
  date: '2026-12-01T10:00:00.000Z',
  description: 'A gentle session to start the day',
  teacher: { id: 1, firstName: 'Kelly', lastName: 'Smith' },
  users: [],
};

// Saves the user in localStorage before the app loads, like a real login does
export const logInAs = async (page: Page, currentUser: AuthResponse): Promise<void> => {
  await page.addInitScript((saved) => {
    localStorage.setItem('token', saved.token);
    localStorage.setItem('user', JSON.stringify(saved));
  }, currentUser);
};
