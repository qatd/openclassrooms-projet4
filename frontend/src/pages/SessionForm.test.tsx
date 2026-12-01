import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../services/api';
import { admin, logInAs, renderApp, response, session } from '../test/helpers';

// Integration test: real page, router and auth service, only the HTTP calls are faked

// Fake answers of the GET routes used by the form and by the sessions list after saving
const getResponses: Record<string, unknown> = {
  '/teacher': [session.teacher],
  '/session/1': session,
  '/session': [],
};

const savedSession = {
  name: 'Morning Flow',
  date: '2026-12-01',
  description: 'A gentle session to start the day',
  teacherId: 1,
};

const fillForm = (values: typeof savedSession): void => {
  fireEvent.change(screen.getByLabelText('Session Name'), { target: { value: values.name } });
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: values.date } });
  fireEvent.change(screen.getByLabelText('Teacher'), { target: { value: String(values.teacherId) } });
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: values.description } });
};

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  logInAs(admin);
  vi.spyOn(api, 'get').mockImplementation((url) => Promise.resolve(response(getResponses[url])));
});

describe('Session creation', () => {
  it('creates the session and goes back to the sessions list', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue(response(session));
    renderApp('/sessions/create');
    await screen.findByRole('option', { name: 'Kelly Smith' });

    fillForm(savedSession);
    fireEvent.click(screen.getByRole('button', { name: 'Create Session' }));

    expect(await screen.findByRole('heading', { name: 'Yoga Sessions' })).toBeDefined();
    expect(post).toHaveBeenCalledWith('/session', savedSession, expect.anything());
  });

  it('shows an error when the session cannot be saved', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(new Error('Network Error'));
    renderApp('/sessions/create');
    await screen.findByRole('option', { name: 'Kelly Smith' });

    fillForm(savedSession);
    fireEvent.click(screen.getByRole('button', { name: 'Create Session' }));

    expect(await screen.findByText('Failed to save session')).toBeDefined();
  });

  it('does not send the form when a required field is missing', async () => {
    const post = vi.spyOn(api, 'post');
    renderApp('/sessions/create');
    await screen.findByRole('option', { name: 'Kelly Smith' });

    fillForm({ ...savedSession, name: '' });
    fireEvent.click(screen.getByRole('button', { name: 'Create Session' }));

    expect((screen.getByLabelText('Session Name') as HTMLInputElement).validity.valueMissing).toBe(true);
    expect(post).not.toHaveBeenCalled();
  });
});

describe('Session update', () => {
  it('updates the session and goes back to the sessions list', async () => {
    const put = vi.spyOn(api, 'put').mockResolvedValue(response(session));
    renderApp('/sessions/edit/1');
    await screen.findByDisplayValue('Morning Flow');

    fireEvent.change(screen.getByLabelText('Session Name'), { target: { value: 'Evening Flow' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Session' }));

    expect(await screen.findByRole('heading', { name: 'Yoga Sessions' })).toBeDefined();
    expect(put).toHaveBeenCalledWith('/session/1', { ...savedSession, name: 'Evening Flow' }, expect.anything());
  });

  it('does not send the form when a required field is missing', async () => {
    const put = vi.spyOn(api, 'put');
    renderApp('/sessions/edit/1');
    await screen.findByDisplayValue('Morning Flow');

    fireEvent.change(screen.getByLabelText('Description'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Session' }));

    expect((screen.getByLabelText('Description') as HTMLTextAreaElement).validity.valueMissing).toBe(true);
    expect(put).not.toHaveBeenCalled();
  });
});
