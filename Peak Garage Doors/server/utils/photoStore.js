// Saves and reads customer photos in Cloudflare R2 (file storage).
// The bucket is c.env.PHOTOS (see wrangler.toml). Each photo is stored as
//   estimates/12/photo-1.jpg   (estimate #12, first photo)

export const photoKey = (estimateId, n) => `estimates/${estimateId}/photo-${n}.jpg`;

// The browser sends photos as base64 text; storage wants the raw bytes
const base64ToBytes = (b64) => Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));

/**
 * Saves an estimate's photos. `photos` is the checked list from validatePhotos.
 * Returns how many were saved (stops at the first failure, so they stay numbered 1, 2, 3).
 */
export async function savePhotos(bucket, estimateId, photos) {
  let saved = 0;
  for (const [i, photo] of photos.entries()) {
    try {
      await bucket.put(photoKey(estimateId, i + 1), base64ToBytes(photo.content), {
        httpMetadata: { contentType: "image/jpeg" },
      });
      saved += 1;
    } catch (err) {
      console.error(`Could not save photo ${i + 1} of estimate ${estimateId}:`, err);
      break;
    }
  }
  return saved;
}

/** Deletes an estimate's saved photos (photo-1 to photo-count). */
export async function deletePhotos(bucket, estimateId, count) {
  const keys = Array.from({ length: count }, (_, i) => photoKey(estimateId, i + 1));
  if (keys.length) await bucket.delete(keys);
}
