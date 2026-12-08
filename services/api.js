import { API_BASE_URL } from '../constants/config';
import { getStoredToken, clearStoredToken } from './tokenStorage';

export class NetworkError extends Error {
  constructor(message = 'No internet connection. Please check your network and try again.') {
    super(message);
    this.name = 'NetworkError';
    this.type = 'network';
  }
}

export class AuthError extends Error {
  constructor(message = 'Unauthorized', status = 401) {
    super(message);
    this.name = 'AuthError';
    this.type = 'auth';
    this.status = status;
  }
}

export class ApiError extends Error {
  constructor(message = 'Request failed', status = 500) {
    super(message);
    this.name = 'ApiError';
    this.type = 'api';
    this.status = status;
  }
}

let unauthorizedHandler = null;
let networkStatusHandler = null;

export function setOnUnauthorized(handler) {
  unauthorizedHandler = handler;
}

export function setOnNetworkStatus(handler) {
  networkStatusHandler = handler;
}

function sanitizeServerMessage(data, status) {
  if (status >= 500) {
    return 'Server error. Please try again later.';
  }
  const raw =
    (data && typeof data === 'object' && typeof data.error === 'string' && data.error) ||
    (typeof data === 'string' ? data.trim() : '');

  if (!raw || raw.startsWith('<') || raw.length > 160) {
    return `Request failed (status ${status}).`;
  }
  return raw;
}

export async function apiFetch(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers: customHeaders = {},
    skipAuth = false,
    skipAuthSignOut = false,
  } = options;

  const headers = {
    Accept: 'application/json',
    ...customHeaders,
  };

  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  if (!skipAuth) {
    const token = await getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const fetchOptions = {
    method,
    headers,
  };

  if (body !== undefined) {
    fetchOptions.body =
      typeof body === 'string' || body instanceof FormData
        ? body
        : JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, fetchOptions);
    if (typeof networkStatusHandler === 'function') {
      networkStatusHandler(false);
    }
  } catch {
    if (typeof networkStatusHandler === 'function') {
      networkStatusHandler(true);
    }
    throw new NetworkError();
  }

  const rawText = await response.text();
  let data = null;
  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = rawText;
    }
  }

  if (response.status === 401) {
    if (!skipAuthSignOut) {
      await clearStoredToken();
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }
    throw new AuthError('Session expired, sign in again.', 401);
  }

  if (!response.ok) {
    throw new ApiError(sanitizeServerMessage(data, response.status), response.status);
  }

  return data;
}
