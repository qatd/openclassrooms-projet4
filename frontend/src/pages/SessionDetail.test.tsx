import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../services/api';
import { admin, logInAs, renderApp, response, session, user } from '../test/helpers';

// Integration test: real page, router and auth service, only the HTTP calls are faked

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('Session detail page', () => {
  it('shows the session information, without the delete button for a regular user', async () => {
    logInAs(user);
    vi.spyOn(api, 'get').mockResolvedValue(response(session));
    renderApp('/sessions/1');

    expect(await screen.findByRole('heading', { name: 'Morning Flow' })).toBeDefined();
    expect(screen.getByText('Tuesday, December 1, 2026')).toBeDefined();
    expect(screen.getByText('Kelly Smith')).toBeDefined();
    expect(screen.getByText('A gentle session to start the day')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  });

  it('shows the edit and delete buttons to an admin', async () => {
    logInAs(admin);
    vi.spyOn(api, 'get').mockResolvedValue(response(session));
    renderApp('/sessions/1');

    expect(await screen.findByRole('button', { name: 'Delete' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeDefined();
  });

  it('deletes the session and goes back to the sessions list', async () => {
    logInAs(admin);
    vi.spyOn(api, 'get').mockResolvedValueOnce(response(session)).mockResolvedValueOnce(response([]));
    const remove = vi.spyOn(api, 'delete').mockResolvedValue(response(null));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderApp('/sessions/1');

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('No sessions available')).toBeDefined();
    expect(remove).toHaveBeenCalledWith('/session/1', expect.anything());
  });

  it('lets a regular user join then leave the session', async () => {
    logInAs(user);
    vi.spyOn(api, 'get')
      .mockResolvedValueOnce(response(session))
      .mockResolvedValueOnce(response({ ...session, users: [user.id] }))
      .mockResolvedValueOnce(response(session));
    const post = vi.spyOn(api, 'post').mockResolvedValue(response(null));
    const remove = vi.spyOn(api, 'delete').mockResolvedValue(response(null));
    renderApp('/sessions/1');

    fireEvent.click(await screen.findByRole('button', { name: 'Join Session' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Leave Session' }));

    expect(await screen.findByRole('button', { name: 'Join Session' })).toBeDefined();
    expect(post).toHaveBeenCalledWith('/session/1/participate/1', {}, expect.anything());
    expect(remove).toHaveBeenCalledWith('/session/1/participate/1', expect.anything());
  });

  it('shows an error when the session cannot be loaded', async () => {
    logInAs(user);
    vi.spyOn(api, 'get').mockRejectedValue(new Error('Network Error'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderApp('/sessions/1');

    expect(await screen.findByText('Failed to load session details')).toBeDefined();
  });
});
