import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../services/auth.service';
import type { AuthResponse } from '../types';
import Navbar from './Navbar';

// Unit test: the auth service is replaced, so each test chooses who is logged in
vi.mock('../services/auth.service', () => ({
  authService: {
    getCurrentUser: vi.fn(),
    isAuthenticated: vi.fn(),
    logout: vi.fn(),
  },
}));

const user: AuthResponse = {
  id: 1,
  email: 'jane@test.com',
  firstName: 'Jane',
  lastName: 'Doe',
  admin: false,
  token: 'fake-token',
};

const logInAs = (currentUser: AuthResponse | null): void => {
  vi.mocked(authService.getCurrentUser).mockReturnValue(currentUser);
  vi.mocked(authService.isAuthenticated).mockReturnValue(currentUser !== null);
};

// Displays the current URL so a test can check a redirection
const CurrentPath = () => <p data-testid="path">{useLocation().pathname}</p>;

const renderNavbar = (): void => {
  render(
    <MemoryRouter initialEntries={['/sessions']}>
      <Navbar />
      <CurrentPath />
    </MemoryRouter>
  );
};

const getLinkNames = (): (string | null)[] => screen.getAllByRole('link').map((link) => link.textContent);

beforeEach(() => {
  vi.resetAllMocks();
});

describe('Navbar', () => {
  it('shows only the login and register links to a visitor', () => {
    logInAs(null);
    renderNavbar();

    expect(getLinkNames()).toEqual(['Yoga Studio', 'Login', 'Register']);
    expect(screen.queryByRole('button', { name: 'Logout' })).toBeNull();
  });

  it('shows the private links and the logout button to a regular user, without session creation', () => {
    logInAs(user);
    renderNavbar();

    expect(getLinkNames()).toEqual(['Yoga Studio', 'Sessions', 'Profile']);
    expect(screen.queryByRole('button', { name: 'Logout' })).not.toBeNull();
  });

  it('also shows the session creation link to an admin', () => {
    logInAs({ ...user, admin: true });
    renderNavbar();

    expect(getLinkNames()).toEqual(['Yoga Studio', 'Sessions', 'Create Session', 'Profile']);
  });

  it('logs the user out and redirects to the login page', () => {
    logInAs(user);
    renderNavbar();

    fireEvent.click(screen.getByRole('button', { name: 'Logout' }));

    expect(authService.logout).toHaveBeenCalledOnce();
    expect(screen.getByTestId('path').textContent).toBe('/login');
  });
});
