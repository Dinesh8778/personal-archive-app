import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { getFileAccessUrl } from './fileService';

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

    if (typeof result.status === 'number' && (result.status < 200 || result.status >= 300)) {
      throw new Error(`Download failed (HTTP ${result.status}).`);
    }

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      throw new Error('Sharing is not available on this device.');
    }

    await Sharing.shareAsync(result.uri);
    return true;
  } catch (err) {
    const sanitized = sanitizeErrorMessage(err);
    throw new Error(sanitized);
  }
}
