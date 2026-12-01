import { fireEvent, screen } from '@testing-library/react';
import { AxiosError } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../services/api';
import { renderApp, response, user } from '../test/helpers';

// Integration test: real page, router and auth service, only the HTTP calls are faked

const fillAndSubmit = (email: string, password: string): void => {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Login' }));
};

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('Login page', () => {
  it('logs the user in and shows the sessions list', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue(response(user));
    vi.spyOn(api, 'get').mockResolvedValue(response([]));
    renderApp('/login');

    fillAndSubmit('jane@test.com', 'password123');

    expect(await screen.findByRole('heading', { name: 'Yoga Sessions' })).toBeDefined();
    expect(post).toHaveBeenCalledWith('/auth/login', { email: 'jane@test.com', password: 'password123' });
    expect(localStorage.getItem('token')).toBe(user.token);
  });

  it('shows the backend error on wrong credentials', async () => {
    const error = new AxiosError('Request failed with status code 401');
    error.response = response({ message: 'Invalid credentials' });
    vi.spyOn(api, 'post').mockRejectedValue(error);
    renderApp('/login');

    fillAndSubmit('jane@test.com', 'wrong-password');

    expect(await screen.findByText('Invalid credentials')).toBeDefined();
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('does not send the form when a required field is missing', () => {
    const post = vi.spyOn(api, 'post');
    renderApp('/login');

    fillAndSubmit('jane@test.com', '');

    expect((screen.getByLabelText('Password') as HTMLInputElement).validity.valueMissing).toBe(true);
    expect(post).not.toHaveBeenCalled();
  });
});
