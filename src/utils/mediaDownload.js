/**
 * mediaDownload.js
 * WhatsApp-style media auto-download + gallery save utility.
 *
 * Flow:
 *   1. downloadMedia()  — streams the remote file into the local cache dir
 *      with progress callbacks so the UI can show a circular progress ring.
 *   2. saveToGallery()  — requests MediaLibrary permission and saves the
 *      cached file to the device's Camera Roll / "Drink Buddy" album.
 *   3. downloadAndSave() — convenience wrapper that runs both steps and
 *      calls the supplied callbacks at each stage.
 */

// expo-file-system v19+ ships a new class-based API as the default export.
// The familiar cacheDirectory / createDownloadResumable functions live in the
// legacy sub-package, which is still fully supported for SDK 54.
import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';

// ── Cache dir inside the app's cache directory ──
const CACHE_DIR = `${FileSystem.cacheDirectory}chat_media/`;

// Make sure the directory exists before we write into it
async function ensureCacheDir() {
  const info = await FileSystem.getInfoAsync(CACHE_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(CACHE_DIR, { intermediates: true });
  }
}

// Deterministic local file path for a given message + type
function getLocalPath(messageId, mediaType) {
  // Use .mp4 for video, .jpg for photo (server always serves JPEG images)
  const ext = mediaType === 'video' ? 'mp4' : 'jpg';
  // Sanitise messageId (strip special characters that are invalid in file names)
  const safe = String(messageId).replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${CACHE_DIR}${safe}.${ext}`;
}

/**
 * Returns the cached local URI if the file already exists, otherwise null.
 * Cheap synchronous-ish check — use before kicking off a download.
 */
export async function getCachedUri(messageId, mediaType) {
  try {
    const path = getLocalPath(messageId, mediaType);
    const info = await FileSystem.getInfoAsync(path);
    return info.exists ? path : null;
  } catch {
    return null;
  }
}

/**
 * Download a remote media URL to the local cache.
 *
 * @param {string}   url        — full HTTPS URL of the media file
 * @param {string}   messageId  — used to build the deterministic cache path
 * @param {'photo'|'video'} mediaType
 * @param {(progress: number) => void} [onProgress]  — 0..1
 * @returns {Promise<string>}   — local file:// URI
 */
export async function downloadMedia(url, messageId, mediaType, onProgress) {
  await ensureCacheDir();
  const localPath = getLocalPath(messageId, mediaType);

  // Already cached → return immediately at 100%
  const info = await FileSystem.getInfoAsync(localPath);
  if (info.exists) {
    onProgress?.(1);
    return localPath;
  }

  const downloadResumable = FileSystem.createDownloadResumable(
    url,
    localPath,
    {
      // Forward the Accept header so CDN / Render returns the file body
      headers: { Accept: mediaType === 'video' ? 'video/*' : 'image/*' },
    },
    ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
      const pct = totalBytesExpectedToWrite > 0
        ? totalBytesWritten / totalBytesExpectedToWrite
        : 0;
      onProgress?.(Math.min(pct, 0.99)); // hold at 99% until done
    }
  );

  const result = await downloadResumable.downloadAsync();
  if (!result?.uri) throw new Error('Download failed — no URI returned');
  onProgress?.(1);
  return result.uri;
}

/**
 * Save a local file URI to the device gallery.
 * Requests MediaLibrary permission if not already granted.
 * Saves into a "Drink Buddy" album so photos/videos are easy to find.
 *
 * @returns {Promise<boolean>} true if saved successfully
 */
export async function saveToGallery(localUri) {
  try {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== 'granted') {
      console.warn('[MediaDownload] Gallery permission denied');
      return false;
    }

    const asset = await MediaLibrary.createAssetAsync(localUri);

    // Put the asset in a named album (best-effort — won't throw on failure)
    try {
      const albumName = 'Drink Buddy';
      const album = await MediaLibrary.getAlbumAsync(albumName);
      if (album) {
        await MediaLibrary.addAssetsToAlbumAsync([asset], album, false);
      } else {
        await MediaLibrary.createAlbumAsync(albumName, asset, false);
      }
    } catch (albumErr) {
      console.warn('[MediaDownload] Album op failed (non-critical):', albumErr?.message);
    }

    return true;
  } catch (e) {
    console.warn('[MediaDownload] saveToGallery error:', e?.message);
    return false;
  }
}

/**
 * Full WhatsApp-style flow: download → save to gallery.
 *
 * Callbacks:
 *   onProgress(0..1)         — called frequently during download
 *   onComplete(localUri, savedToGallery) — called when done
 *   onError(error)           — called on any failure
 *
 * @returns {Promise<void>}
 */
export async function downloadAndSave(url, messageId, mediaType, callbacks = {}) {
  const { onProgress, onComplete, onError } = callbacks;
  try {
    if (!url) throw new Error('No URL provided');

    const localUri = await downloadMedia(url, messageId, mediaType, onProgress);
    const saved    = await saveToGallery(localUri);

    onComplete?.(localUri, saved);
  } catch (e) {
    console.warn('[MediaDownload] downloadAndSave error:', e?.message);
    onError?.(e);
  }
}
