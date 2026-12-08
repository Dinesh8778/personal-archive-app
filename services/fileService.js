import { API_BASE_URL } from '../constants/config';
import { apiFetch } from './api';

/**
 * List folders and files in a storage space.
 * @param {{ space?: 'public' | 'private', path?: string, q?: string }} params
 * @returns {Promise<{ folders: string[], files: Array<{ key: string, name: string, size: number, date: string }> }>}
 */
export async function listFiles({ space = 'public', path = '', q = '' } = {}) {
  const normalizedSpace = space === 'private' ? 'private' : 'public';
  const params = new URLSearchParams();
  params.set('space', normalizedSpace);

  if (path) {
    params.set('path', path);
  }

  const trimmedQuery = typeof q === 'string' ? q.trim() : '';
  if (trimmedQuery) {
    params.set('q', trimmedQuery);
  }

  const data = await apiFetch(`/api/list?${params.toString()}`, {
    method: 'GET',
  });

  return {
    folders: Array.isArray(data?.folders) ? data.folders : [],
    files: Array.isArray(data?.files) ? data.files : [],
  };
}

/**
 * Create a folder in the specified space and path.
 * @param {{ space: 'public' | 'private', path?: string, name: string }} params
 * @returns {Promise<{ ok: boolean }>}
 */
export async function createFolder({ space, path = '', name }) {
  const normalizedSpace = space === 'private' ? 'private' : 'public';
  return apiFetch('/api/manage', {
    method: 'POST',
    body: {
      action: 'mkdir',
      space: normalizedSpace,
      path: path || '',
      name,
    },
  });
}

/**
 * Delete a file or folder (and all its contents).
 * @param {{ key: string, folder: boolean }} params
 * @returns {Promise<{ ok: boolean }>}
 */
export async function deleteItem({ key, folder }) {
  return apiFetch('/api/manage', {
    method: 'POST',
    body: {
      action: 'delete',
      key,
      folder: Boolean(folder),
    },
  });
}

/**
 * Request a presigned PUT URL for uploading a single file.
 * Expires in 10 minutes; call right before starting the upload.
 * @param {{ space: 'public' | 'private', path?: string, name: string, type?: string }} params
 * @returns {Promise<{ url: string }>}
 */
export async function getUploadUrl({ space, path = '', name, type = 'application/octet-stream' }) {
  const normalizedSpace = space === 'private' ? 'private' : 'public';
  const contentType = type || 'application/octet-stream';

  const data = await apiFetch('/api/upload-url', {
    method: 'POST',
    body: {
      space: normalizedSpace,
      path: path || '',
      name,
      type: contentType,
    },
  });

  if (!data || typeof data.url !== 'string' || !data.url) {
    throw new Error('Server did not return an upload URL.');
  }

  return { url: data.url };
}

/**
 * Build a direct inline URL for a public file.
 * @param {string} key
 * @returns {string}
 */
export function buildPublicFileUrl(key) {
  return `${API_BASE_URL}/f/${encodeURI(key)}?inline`;
}

/**
 * Request a temporary 24-hour share link for a private file.
 * @param {{ key: string, hours?: number }} params
 * @returns {Promise<{ link: string }>}
 */
export async function createShareLink({ key, hours = 24 }) {
  const data = await apiFetch('/api/manage', {
    method: 'POST',
    body: {
      action: 'share',
      key,
      hours,
    },
  });

  if (!data || typeof data.link !== 'string' || !data.link) {
    throw new Error('Server did not return a share link.');
  }

  return { link: data.link };
}

/**
 * Resolve an access URL for either a public or private file key.
 * Public keys use the built /f/...?inline URL; private keys request a 24h share link.
 * @param {string} key
 * @returns {Promise<{ link: string, isPrivate: boolean }>}
 */
export async function getFileAccessUrl(key) {
  const isPrivate = String(key || '').startsWith('private/');
  if (!isPrivate) {
    return {
      link: buildPublicFileUrl(key),
      isPrivate: false,
    };
  }

  const { link } = await createShareLink({ key, hours: 24 });
  return {
    link,
    isPrivate: true,
  };
}
