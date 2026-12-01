import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../services/api';
import { admin, logInAs, renderApp, response, session, user } from '../test/helpers';

// Integration test: real page, router and auth service, only the HTTP calls are faked

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('Sessions page', () => {
  it('shows the sessions list, without the admin buttons for a regular user', async () => {
    logInAs(user);
    vi.spyOn(api, 'get').mockResolvedValue(response([session]));
    renderApp('/sessions');

    expect(await screen.findByRole('heading', { name: 'Morning Flow' })).toBeDefined();
    expect(screen.getByText('Teacher: Kelly Smith')).toBeDefined();
    expect(screen.getByText('A gentle session to start the day')).toBeDefined();
    expect(screen.getByRole('link', { name: 'View Details' })).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Create Session' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  });

  it('shows the create and delete buttons to an admin', async () => {
    logInAs(admin);
    vi.spyOn(api, 'get').mockResolvedValue(response([session]));
    renderApp('/sessions');

    expect(await screen.findByRole('button', { name: 'Delete' })).toBeDefined();
    // One link in the navbar, one in the page header
    expect(screen.getAllByRole('link', { name: 'Create Session' })).toHaveLength(2);
  });

  it('deletes a session from the list', async () => {
    logInAs(admin);
    vi.spyOn(api, 'get').mockResolvedValueOnce(response([session])).mockResolvedValueOnce(response([]));
    const remove = vi.spyOn(api, 'delete').mockResolvedValue(response(null));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderApp('/sessions');

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('No sessions available')).toBeDefined();
    expect(remove).toHaveBeenCalledWith('/session/1', expect.anything());
  });

  it('shows an error when the sessions cannot be loaded', async () => {
    logInAs(user);
    vi.spyOn(api, 'get').mockRejectedValue(new Error('Network Error'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderApp('/sessions');

    expect(await screen.findByText('Failed to load sessions')).toBeDefined();
  });
});
