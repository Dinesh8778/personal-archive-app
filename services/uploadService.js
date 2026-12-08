import * as FileSystem from 'expo-file-system/legacy';
import { getUploadUrl } from './fileService';

/**
 * Redact any http/https URLs from error text so signed URLs are never logged or shown.
 * @param {unknown} err
 * @returns {string}
 */
function sanitizeErrorMessage(err) {
  const raw =
    err instanceof Error
      ? err.message || String(err)
      : typeof err === 'string'
        ? err
        : String(err || 'Upload failed');

  return raw.replace(/https?:\/\/[^\s"'<>]+/gi, '[url]');
}

/**
 * Read a local URI as a Blob via XMLHttpRequest GET (responseType = 'blob').
 * @param {string} uri
 * @returns {Promise<Blob>}
 */
function readBlobWithXhr(uri) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', uri, true);
    xhr.responseType = 'blob';
    xhr.onload = () => {
      if ((xhr.status >= 200 && xhr.status < 300) || xhr.status === 0) {
        if (xhr.response) {
          resolve(xhr.response);
          return;
        }
      }
      reject(new Error(`Unable to read selected file (HTTP ${xhr.status}).`));
    };
    xhr.onerror = () => {
      reject(new Error('Unable to read selected file (XHR network error).'));
    };
    xhr.send();
  });
}

/**
 * Read a local picked file URI as a Blob.
 * Tries unmodified fetch(), then XHR blob GET, then decodeURI() for file:// URIs.
 * @param {string} uri
 * @returns {Promise<Blob>}
 */
async function readFileAsBlob(uri) {
  try {
    const response = await fetch(uri);
    if (response.ok) {
      return await response.blob();
    }
  } catch {
    // Fall through to XHR blob reader
  }

  try {
    return await readBlobWithXhr(uri);
  } catch (xhrErr) {
    if (uri.startsWith('file://')) {
      const decoded = decodeURI(uri);
      if (decoded !== uri) {
        try {
          const decodedRes = await fetch(decoded);
          if (decodedRes.ok) {
            return await decodedRes.blob();
          }
        } catch {
          // Fall through to XHR on decoded URI
        }
        return await readBlobWithXhr(decoded);
      }
    }
    throw xhrErr;
  }
}

/**
 * Upload a Blob via XMLHttpRequest PUT with progress and abort support.
 * @param {{
 *   url: string,
 *   blob: Blob,
 *   contentType: string,
 *   onProgress?: (percent: number) => void,
 *   onTaskCreated?: (task: { cancelAsync: () => Promise<void> }) => void,
 * }} params
 */
function putBlobWithProgress({ url, blob, contentType, onProgress, onTaskCreated }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url, true);
    xhr.timeout = 0;
    xhr.setRequestHeader('Content-Type', contentType);

    if (xhr.upload) {
      xhr.upload.onprogress = (event) => {
        if (!onProgress) return;
        if (event.lengthComputable && event.total > 0) {
          const pct = Math.min(
            100,
            Math.max(0, Math.round((event.loaded / event.total) * 100))
          );
          onProgress(pct);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Upload failed (HTTP ${xhr.status})`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error during upload.'));
    };

    xhr.ontimeout = () => {
      reject(new Error('Upload timed out.'));
    };

    xhr.onabort = () => {
      reject(new Error('Upload cancelled'));
    };

    if (onTaskCreated) {
      onTaskCreated({
        cancelAsync: () => {
          xhr.abort();
          return Promise.resolve();
        },
      });
    }

    xhr.send(blob);
  });
}

/**
 * Upload a single local file via presigned PUT using fetch(.blob()) + XMLHttpRequest.
 * Attempts best-effort cleanup of picker cache files after success.
 *
 * @param {{
 *   space: 'public' | 'private',
 *   path?: string,
 *   file: { uri: string, name: string, mimeType?: string },
 *   onProgress?: (percent: number) => void,
 *   onTaskCreated?: (task: { cancelAsync: () => Promise<void> }) => void,
 * }} params
 */
export async function uploadSingleFile({
  space,
  path = '',
  file,
  onProgress,
  onTaskCreated,
}) {
  const contentType = file.mimeType || 'application/octet-stream';

  try {
    if (!file.uri || typeof file.uri !== 'string') {
      throw new Error('Missing file URI.');
    }

    const blob = await readFileAsBlob(file.uri);
    if (!blob || blob.size === 0) {
      throw new Error('Selected file is empty (0 bytes).');
    }

    const { url } = await getUploadUrl({
      space,
      path,
      name: file.name,
      type: contentType,
    });

    await putBlobWithProgress({
      url,
      blob,
      contentType,
      onProgress,
      onTaskCreated,
    });

    try {
      await FileSystem.deleteAsync(file.uri, { idempotent: true });
    } catch {
      // Ignore cleanup errors for picker cache files outside FileSystem scope
    }

    return true;
  } catch (err) {
    const sanitized = sanitizeErrorMessage(err);
    console.warn('[uploadSingleFile] Upload failed:', sanitized);
    throw new Error(sanitized);
  }
}
