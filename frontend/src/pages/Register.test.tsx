import { fireEvent, screen } from '@testing-library/react';
import { AxiosError } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../services/api';
import { renderApp, response, user } from '../test/helpers';

// Integration test: real page, router and auth service, only the HTTP calls are faked

const newUser = { firstName: 'Jane', lastName: 'Doe', email: 'jane@test.com', password: 'password123' };

const fillAndSubmit = (values: typeof newUser): void => {
  fireEvent.change(screen.getByLabelText('First Name'), { target: { value: values.firstName } });
  fireEvent.change(screen.getByLabelText('Last Name'), { target: { value: values.lastName } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: values.email } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: values.password } });
  fireEvent.click(screen.getByRole('button', { name: 'Register' }));
};

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('Register page', () => {
  it('creates the account and shows the sessions list', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue(response(user));
    vi.spyOn(api, 'get').mockResolvedValue(response([]));
    renderApp('/register');

    fillAndSubmit(newUser);

    expect(await screen.findByRole('heading', { name: 'Yoga Sessions' })).toBeDefined();
    expect(post).toHaveBeenCalledWith('/auth/register', newUser);
    expect(localStorage.getItem('token')).toBe(user.token);
  });

  it('shows the backend error when the account cannot be created', async () => {
    const error = new AxiosError('Request failed with status code 400');
    error.response = response({ message: 'Email already exists' });
    vi.spyOn(api, 'post').mockRejectedValue(error);
    renderApp('/register');

    fillAndSubmit(newUser);

    expect(await screen.findByText('Email already exists')).toBeDefined();
  });

  it('does not send the form when a required field is missing', () => {
    const post = vi.spyOn(api, 'post');
    renderApp('/register');

    fillAndSubmit({ ...newUser, lastName: '' });

    expect((screen.getByLabelText('Last Name') as HTMLInputElement).validity.valueMissing).toBe(true);
    expect(post).not.toHaveBeenCalled();
  });
});
