// Shrinks a photo in the browser before it is sent, so it uploads quickly
// even on a weak phone signal and fits easily in the estimate email.
// A 4 MB phone photo usually comes out around 150-350 KB.

const MAX_SIDE = 1280; // longest side, in pixels
const QUALITY = 0.75; // JPEG quality, 0 to 1

/**
 * Turns an image file into a smaller JPEG.
 * Resolves to { content, previewUrl, sizeKb }:
 *   content     base64 text of the JPEG, ready to send to the backend
 *   previewUrl  a temporary URL for showing a thumbnail (free it with URL.revokeObjectURL)
 * Rejects if the browser cannot read the file (for example some HEIC photos on a computer).
 */
export async function shrinkPhoto(file) {
  // createImageBitmap also turns the photo upright if the phone stored it sideways.
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not shrink photo'))), 'image/jpeg', QUALITY)
  );

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

  return {
    content: dataUrl.slice(dataUrl.indexOf(',') + 1), // drop "data:image/jpeg;base64,"
    previewUrl: URL.createObjectURL(blob),
    sizeKb: Math.round(blob.size / 1024),
  };
}
