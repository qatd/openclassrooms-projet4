import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../services/api';
import { logInAs, renderApp, response, user } from '../test/helpers';
import type { User } from '../types';

// Integration test: real page, router and auth service, only the HTTP calls are faked

const userInfo: User = {
  id: 1,
  email: 'jane@test.com',
  firstName: 'Jane',
  lastName: 'Doe',
  admin: false,
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-15T10:00:00.000Z',
};

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('Profile page', () => {
  it('shows the user information', async () => {
    logInAs(user);
    const get = vi.spyOn(api, 'get').mockResolvedValue(response(userInfo));
    renderApp('/profile');

    expect(await screen.findByText('Jane')).toBeDefined();
    expect(screen.getByText('Doe')).toBeDefined();
    expect(screen.getByText('jane@test.com')).toBeDefined();
    expect(screen.getByText('User')).toBeDefined();
    expect(screen.getByText('January 15, 2026')).toBeDefined();
    expect(get).toHaveBeenCalledWith('/user/1', expect.anything());
  });

  it('deletes the account and goes back to the login page', async () => {
    logInAs(user);
    vi.spyOn(api, 'get').mockResolvedValue(response(userInfo));
    const remove = vi.spyOn(api, 'delete').mockResolvedValue(response(null));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderApp('/profile');

    fireEvent.click(await screen.findByRole('button', { name: 'Delete Account' }));

    expect(await screen.findByRole('heading', { name: 'Login to Yoga Studio' })).toBeDefined();
    expect(remove).toHaveBeenCalledWith('/user/1', expect.anything());
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('shows an error when the profile cannot be loaded', async () => {
    logInAs(user);
    vi.spyOn(api, 'get').mockRejectedValue(new Error('Network Error'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderApp('/profile');

    expect(await screen.findByText('Failed to load user information')).toBeDefined();
  });
});
