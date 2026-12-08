/**
 * Validate and sanitize a new folder name to match the server's cleanKey rules:
 * - trimmed, non-empty, not "." or "..", no "/", at most 100 chars
 * - server replaces any character outside [A-Za-z0-9_.\- ] with "_" and trims
 * @param {string} rawName
 * @returns {{ valid: boolean, error: string | null, trimmed: string, sanitized: string, willDiffer: boolean }}
 */
export function validateFolderName(rawName) {
  const trimmed = String(rawName ?? '').trim();

  if (!trimmed) {
    return {
      valid: false,
      error: 'Folder name cannot be empty.',
      trimmed,
      sanitized: '',
      willDiffer: false,
    };
  }

  if (trimmed.includes('/')) {
    return {
      valid: false,
      error: 'Folder name cannot contain "/".',
      trimmed,
      sanitized: '',
      willDiffer: false,
    };
  }

  if (trimmed === '.' || trimmed === '..') {
    return {
      valid: false,
      error: 'Folder name cannot be "." or "..".',
      trimmed,
      sanitized: '',
      willDiffer: false,
    };
  }

  if (trimmed.length > 100) {
    return {
      valid: false,
      error: 'Folder name must be 100 characters or fewer.',
      trimmed,
      sanitized: '',
      willDiffer: false,
    };
  }

  const sanitized = trimmed.replace(/[^\w.\- ]/g, '_').trim();
  if (!sanitized || sanitized === '.' || sanitized === '..') {
    return {
      valid: false,
      error: 'Folder name contains only unsupported characters.',
      trimmed,
      sanitized,
      willDiffer: false,
    };
  }

  return {
    valid: true,
    error: null,
    trimmed,
    sanitized,
    willDiffer: sanitized !== trimmed,
  };
}

/**
 * Build a clean storage key by joining non-empty segments with "/".
 * @param {...string} parts
 * @returns {string}
 */
export function buildStorageKey(...parts) {
  return parts
    .flatMap((part) => String(part || '').split('/'))
    .map((seg) => seg.trim())
    .filter(Boolean)
    .join('/');
}
