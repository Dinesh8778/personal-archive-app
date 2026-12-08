const FILE_TYPE_GROUPS = [
  { label: 'PDF', color: '#D64545', exts: ['pdf'] },
  { label: 'DOC', color: '#2B6CD3', exts: ['doc', 'docx', 'odt', 'rtf'] },
  { label: 'XLS', color: '#1E8E4E', exts: ['xls', 'xlsx', 'csv', 'ods'] },
  { label: 'PPT', color: '#E2672A', exts: ['ppt', 'pptx', 'odp', 'key'] },
  { label: 'TXT', color: '#6B7280', exts: ['txt', 'md', 'log'] },
  { label: 'ZIP', color: '#B7791F', exts: ['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2'] },
  {
    label: 'IMG',
    color: '#8A5CD6',
    exts: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'heic', 'avif', 'ico'],
  },
  { label: 'AUD', color: '#D6457F', exts: ['mp3', 'wav', 'flac', 'm4a', 'ogg', 'aac'] },
  { label: 'VID', color: '#C2410C', exts: ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v'] },
  {
    label: '</>',
    color: '#475569',
    exts: [
      'js', 'ts', 'jsx', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'cs',
      'go', 'rs', 'php', 'rb', 'json', 'html', 'css', 'xml', 'yml', 'yaml', 'sh', 'sql',
    ],
  },
];

const DEFAULT_FILE_TYPE = { label: 'FILE', color: '#8A93A0' };

const EXT_TO_TYPE = Object.create(null);
for (const group of FILE_TYPE_GROUPS) {
  for (const ext of group.exts) {
    EXT_TO_TYPE[ext] = { label: group.label, color: group.color };
  }
}

/**
 * Extract lowercase extension from a filename or relative path.
 * @param {string} filename
 * @returns {string}
 */
export function getFileExtension(filename = '') {
  const base = String(filename).split('/').pop() || '';
  const dotIndex = base.lastIndexOf('.');
  if (dotIndex <= 0 || dotIndex === base.length - 1) {
    return '';
  }
  return base.slice(dotIndex + 1).toLowerCase();
}

/**
 * Return `{ label, color }` for a given filename based on its extension.
 * @param {string} filename
 * @returns {{ label: string, color: string }}
 */
export function getFileTypeInfo(filename = '') {
  const ext = getFileExtension(filename);
  return EXT_TO_TYPE[ext] || DEFAULT_FILE_TYPE;
}

const PREVIEW_IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);
const PREVIEW_TEXT_EXTS = new Set([
  'txt', 'md', 'log', 'json', 'csv',
  'js', 'ts', 'jsx', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'cs',
  'go', 'rs', 'php', 'rb', 'html', 'css', 'xml', 'yml', 'yaml', 'sh', 'sql',
]);

/**
 * Determine in-app preview mode: 'image', 'text', or 'other'.
 * @param {string} filename
 * @returns {'image' | 'text' | 'other'}
 */
export function getPreviewKind(filename = '') {
  const ext = getFileExtension(filename);
  if (PREVIEW_IMAGE_EXTS.has(ext)) return 'image';
  if (PREVIEW_TEXT_EXTS.has(ext)) return 'text';
  return 'other';
}
