import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from './services/api';
import { logInAs, renderApp, response, user } from './test/helpers';

// Integration test: real routes, PrivateRoute and auth service, only the HTTP calls are faked

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('App', () => {
  it('redirects a visitor to the login page when opening a private page', () => {
    renderApp('/sessions');

    expect(screen.getByRole('heading', { name: 'Login to Yoga Studio' })).toBeDefined();
  });

  it('logs the user out and goes back to the login page', async () => {
    logInAs(user);
    vi.spyOn(api, 'get').mockResolvedValue(response([]));
    renderApp('/sessions');

    fireEvent.click(await screen.findByRole('button', { name: 'Logout' }));

    expect(screen.getByRole('heading', { name: 'Login to Yoga Studio' })).toBeDefined();
    expect(localStorage.getItem('token')).toBeNull();
  });
});
