import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { getFileAccessUrl } from './fileService';
import { getFileExtension } from '../utils/fileTypes';

const EXT_TO_MIME = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  odt: 'application/vnd.oasis.opendocument.text',
  rtf: 'application/rtf',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv',
  ods: 'application/vnd.oasis.opendocument.spreadsheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  odp: 'application/vnd.oasis.opendocument.presentation',
  txt: 'text/plain',
  md: 'text/markdown',
  log: 'text/plain',
  json: 'application/json',
  xml: 'application/xml',
  html: 'text/html',
  css: 'text/css',
  js: 'application/javascript',
  zip: 'application/zip',
  rar: 'application/vnd.rar',
  '7z': 'application/x-7z-compressed',
  tar: 'application/x-tar',
  gz: 'application/gzip',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
  heic: 'image/heic',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  flac: 'audio/flac',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  aac: 'audio/aac',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  mkv: 'video/x-matroska',
  webm: 'video/webm',
  avi: 'video/x-msvideo',
};

function getMimeTypeFromFilename(filename) {
  const ext = getFileExtension(filename);
  return EXT_TO_MIME[ext] || undefined;
}

/**
 * Redact any http/https URLs from error text so private links/tokens are never logged or shown.
 * @param {unknown} err
 * @returns {string}
 */
function sanitizeErrorMessage(err) {
  const raw =
    err instanceof Error
      ? err.message || String(err)
      : typeof err === 'string'
        ? err
        : String(err || 'Download failed');

  return raw.replace(/https?:\/\/[^\s"'<>]+/gi, '[url]');
}

const ONE_HOUR_SECONDS = 60 * 60;

/**
 * Remove cached download files ("dl_*") older than 1 hour.
 * Never throws so cleanup cannot break app launch or downloads.
 */
export async function cleanupOldDownloads() {
  try {
    if (!FileSystem.cacheDirectory) return;
    const entries = await FileSystem.readDirectoryAsync(
      FileSystem.cacheDirectory
    );
    const cutoffSec = Date.now() / 1000 - ONE_HOUR_SECONDS;

    for (const entry of entries) {
      if (!entry.startsWith('dl_')) continue;
      const uri = `${FileSystem.cacheDirectory}${entry}`;
      try {
        const info = await FileSystem.getInfoAsync(uri);
        if (
          info.exists &&
          typeof info.modificationTime === 'number' &&
          info.modificationTime < cutoffSec
        ) {
          await FileSystem.deleteAsync(uri, { idempotent: true });
        }
      } catch {
        // Ignore per-file cleanup errors
      }
    }
  } catch {
    // Ignore directory read errors
  }
}

/**
 * Download a file into the app cache directory with progress, then open the Android
 * system share sheet via expo-sharing so the user can open it in another app.
 *
 * @param {{
 *   key: string,
 *   name: string,
 *   onProgress?: (percent: number) => void,
 *   onResumableCreated?: (resumable: any) => void,
 * }} params
 */
export async function downloadAndShareFile({
  key,
  name,
  onProgress,
  onResumableCreated,
}) {
  try {
    if (!FileSystem.cacheDirectory) {
      throw new Error('Cache directory is unavailable.');
    }

    await cleanupOldDownloads();

    const { link } = await getFileAccessUrl(key);
    const safeName = String(name || 'file').replace(/[^\w.\-]/g, '_');
    const localUri = `${FileSystem.cacheDirectory}dl_${Date.now()}_${safeName}`;

    const resumable = FileSystem.createDownloadResumable(
      link,
      localUri,
      {},
      (progressData) => {
        if (!onProgress) return;
        const expected = progressData?.totalBytesExpectedToWrite || 0;
        const written = progressData?.totalBytesWritten || 0;
        if (expected > 0) {
          const pct = Math.min(
            100,
            Math.max(0, Math.round((written / expected) * 100))
          );
          onProgress(pct);
        }
      }
    );

    if (onResumableCreated) {
      onResumableCreated(resumable);
    }

    const result = await resumable.downloadAsync();
    if (!result || !result.uri) {
      throw new Error('Download was cancelled.');
    }

    if (
      typeof result.status === 'number' &&
      (result.status < 200 || result.status >= 300)
    ) {
      throw new Error(`Download failed (HTTP ${result.status}).`);
    }

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      throw new Error('Sharing is not available on this device.');
    }

    const mimeType = getMimeTypeFromFilename(name);
    const shareOptions = {
      dialogTitle: `Open ${name || 'file'}`,
    };
    if (mimeType) {
      shareOptions.mimeType = mimeType;
    }

    await Sharing.shareAsync(result.uri, shareOptions);
    return true;
  } catch (err) {
    const sanitized = sanitizeErrorMessage(err);
    throw new Error(sanitized);
  }
}
