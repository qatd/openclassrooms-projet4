import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthResponse } from '../types';
import api from './api';
import { authService } from './auth.service';

// Unit test: the HTTP client is replaced, so no request is sent
vi.mock('./api', () => ({ default: { post: vi.fn() } }));

const user: AuthResponse = {
  id: 1,
  email: 'jane@test.com',
  firstName: 'Jane',
  lastName: 'Doe',
  admin: false,
  token: 'fake-token',
};

const saveUser = (): void => {
  localStorage.setItem('token', user.token);
  localStorage.setItem('user', JSON.stringify(user));
};

const getSavedUser = (): AuthResponse | null => JSON.parse(localStorage.getItem('user') ?? 'null');

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
});

describe('login', () => {
  const credentials = { email: 'jane@test.com', password: 'password123' };

  it('sends the credentials and saves the user and the token', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: user });

    await expect(authService.login(credentials)).resolves.toEqual(user);

    expect(api.post).toHaveBeenCalledWith('/auth/login', credentials);
    expect(localStorage.getItem('token')).toBe('fake-token');
    expect(getSavedUser()).toEqual(user);
  });

  it('saves nothing when the response has no token', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { ...user, token: '' } });

    await authService.login(credentials);

    expect(localStorage.getItem('token')).toBeNull();
    expect(getSavedUser()).toBeNull();
  });

  it('saves nothing and passes the error on when the login is refused', async () => {
    const error = new Error('Invalid credentials');
    vi.mocked(api.post).mockRejectedValue(error);

    await expect(authService.login(credentials)).rejects.toBe(error);

    expect(localStorage.getItem('token')).toBeNull();
    expect(getSavedUser()).toBeNull();
  });
});

describe('register', () => {
  const data = { email: 'jane@test.com', password: 'password123', firstName: 'Jane', lastName: 'Doe' };

  it('sends the form data and saves the user and the token', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: user });

    await expect(authService.register(data)).resolves.toEqual(user);

    expect(api.post).toHaveBeenCalledWith('/auth/register', data);
    expect(localStorage.getItem('token')).toBe('fake-token');
    expect(getSavedUser()).toEqual(user);
  });

  it('saves nothing when the response has no token', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { ...user, token: '' } });

    await authService.register(data);

    expect(localStorage.getItem('token')).toBeNull();
    expect(getSavedUser()).toBeNull();
  });
});

describe('logout', () => {
  it('removes the user and the token', () => {
    saveUser();

    authService.logout();

    expect(localStorage.getItem('token')).toBeNull();
    expect(getSavedUser()).toBeNull();
  });
});

describe('getCurrentUser', () => {
  it('returns the saved user', () => {
    saveUser();

    expect(authService.getCurrentUser()).toEqual(user);
  });

  it('returns null when nobody is logged in', () => {
    expect(authService.getCurrentUser()).toBeNull();
  });
});

describe('updateCurrentUser', () => {
  it('changes only the given fields and saves the result', () => {
    saveUser();

    const updatedUser = authService.updateCurrentUser({ admin: true });

    expect(updatedUser).toEqual({ ...user, admin: true });
    expect(getSavedUser()).toEqual({ ...user, admin: true });
  });

  it('returns null and saves nothing when nobody is logged in', () => {
    expect(authService.updateCurrentUser({ admin: true })).toBeNull();
    expect(getSavedUser()).toBeNull();
  });
});

describe('getToken', () => {
  it('returns the saved token', () => {
    saveUser();

    expect(authService.getToken()).toBe('fake-token');
  });

  it('returns null when nobody is logged in', () => {
    expect(authService.getToken()).toBeNull();
  });
});

describe('isAuthenticated', () => {
  it('returns true when a token is saved', () => {
    saveUser();

    expect(authService.isAuthenticated()).toBe(true);
  });

  it('returns false when no token is saved', () => {
    expect(authService.isAuthenticated()).toBe(false);
  });
});
