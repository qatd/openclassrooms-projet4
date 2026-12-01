import { render } from '@testing-library/react';
import type { AxiosResponse } from 'axios';
import App from '../App';
import type { AuthResponse, Session } from '../types';

export const user: AuthResponse = {
  id: 1,
  email: 'jane@test.com',
  firstName: 'Jane',
  lastName: 'Doe',
  admin: false,
  token: 'fake-token',
};

export const admin: AuthResponse = { ...user, admin: true };

export const session: Session = {
  id: 1,
  name: 'Morning Flow',
  date: '2026-12-01T10:00:00.000Z',
  description: 'A gentle session to start the day',
  teacher: { id: 1, firstName: 'Kelly', lastName: 'Smith' },
  users: [],
};

// Saves the user in localStorage, like a real login does
export const logInAs = (currentUser: AuthResponse): void => {
  localStorage.setItem('token', currentUser.token);
  localStorage.setItem('user', JSON.stringify(currentUser));
};

// Renders the whole app (router, PrivateRoute, Navbar) at the given URL
export const renderApp = (path: string): void => {
  window.history.pushState({}, '', path);
  render(<App />);
};

// Fake HTTP response: the app only reads `data`
export const response = <T,>(data: T): AxiosResponse<T> => ({ data }) as AxiosResponse<T>;
