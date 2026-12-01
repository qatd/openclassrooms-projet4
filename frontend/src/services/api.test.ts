import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import api, { getApiErrorMessage } from './api';

// Axios error as received when the backend answers with the given body
const createAxiosError = (data: unknown): AxiosError => {
  const config = { headers: new AxiosHeaders() };
  const response: AxiosResponse = { data, status: 400, statusText: 'Bad Request', headers: {}, config };
  return new AxiosError('Request failed', AxiosError.ERR_BAD_REQUEST, config, null, response);
};

describe('api', () => {
  it('sends requests to the /api prefix', () => {
    expect(api.defaults.baseURL).toBe('/api');
  });
});

describe('getApiErrorMessage', () => {
  it('returns the backend message when there is one', () => {
    const error = createAxiosError({ message: 'Invalid credentials' });

    expect(getApiErrorMessage(error, 'Login failed')).toBe('Invalid credentials');
  });

  it('returns the fallback when the backend sends no message', () => {
    expect(getApiErrorMessage(createAxiosError({}), 'Login failed')).toBe('Login failed');
  });

  it('returns the fallback when the backend does not answer', () => {
    expect(getApiErrorMessage(new AxiosError('Network Error'), 'Login failed')).toBe('Login failed');
  });

  it('returns the fallback when the error does not come from axios', () => {
    const error = Object.assign(new Error('Unexpected'), { response: { data: { message: 'Not from axios' } } });

    expect(getApiErrorMessage(error, 'Login failed')).toBe('Login failed');
  });
});
