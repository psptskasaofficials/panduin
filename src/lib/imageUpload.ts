/**
 * Shared client-side image compression and validation helper
 * used by Question Bank stimulus attachments and Hero Banner image uploads.
 */

export interface ImageCompressOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  maxBytes?: number;
}

/** Check whether a string looks like a renderable image URL or data URI. */
export function isValidImageSrc(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  );
}

/**
 * Resize and compress a user-selected image File into a lightweight Data URL
 * so it can be stored cleanly in JSONB/text columns without external hosting.
 */
export async function compressImageFileToDataUrl(
  file: File,
  options: ImageCompressOptions = {}
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File yang dipilih harus berupa gambar (PNG, JPG, WebP, atau SVG).');
  }

  const maxBytes = options.maxBytes ?? 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('Ukuran file gambar maksimal 5 MB.');
  }

  // Keep SVG text directly if under 120 KB
  if (file.type === 'image/svg+xml' && file.size <= 120 * 1024) {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Gagal membaca file SVG.'));
      reader.readAsDataURL(file);
    });
  }

  const maxWidth = options.maxWidth ?? 960;
  const maxHeight = options.maxHeight ?? 720;
  const quality = options.quality ?? 0.82;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gambar tidak dapat dimuat.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxWidth / Math.max(img.width, 1), maxHeight / Math.max(img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung pemrosesan kanvas gambar.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    // Prefer WebP when supported, fallback to JPEG
    const webp = canvas.toDataURL('image/webp', quality);
    if (webp.startsWith('data:image/webp')) {
      return webp;
    }
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
