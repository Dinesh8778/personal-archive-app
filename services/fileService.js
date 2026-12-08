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
