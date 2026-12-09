import { apiFetch, ApiError, NetworkError } from './api';
import {
  getStoredToken,
  setStoredToken,
  clearStoredToken,
} from './tokenStorage';

export async function loginWithPassword(password) {
  const data = await apiFetch('/api/login', {
    method: 'POST',
    body: { password, client: 'mobile' },
    skipAuth: true,
    skipAuthSignOut: true,
  });

  if (!data || !data.ok || !data.token) {
    throw new ApiError('Unexpected response from server.', 500);
  }

  await setStoredToken(data.token);
  return true;
}

export async function restoreSession() {
  const token = await getStoredToken();
  if (!token) {
    return false;
  }

  try {
    const data = await apiFetch('/api/me', {
      method: 'GET',
    });

    if (data && data.authed === true) {
      return true;
    }

    await clearStoredToken();
    return false;
  } catch (err) {
    if (err instanceof NetworkError) {
      return true;
    }
    throw err;
  }
}

export async function logoutSession() {
  try {
    await apiFetch('/api/logout', {
      method: 'POST',
      skipAuthSignOut: true,
    });
  } catch {
    // Always clear local token even if network is unavailable
  } finally {
    await clearStoredToken();
  }
}
