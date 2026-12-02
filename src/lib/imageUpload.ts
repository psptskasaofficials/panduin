/**
 * Shared client-side image compression and validation helper
 * used by Question Bank stimulus attachments, Curator Studio, and Hero Banner image uploads.
 * Enforces tight byte limits so images do not bloat database storage.
 */

export interface ImageCompressOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  maxBytes?: number;
  maxOutputBytes?: number;
}

/** Estimate size in kilobytes of a Data URL or string payload. */
export function estimateDataUrlKb(dataUrl: string): number {
  if (!dataUrl) return 0;
  return Math.max(1, Math.round(dataUrl.length / 1024));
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
 * Resize and iteratively compress a user-selected image File into a lightweight Data URL
 * strictly capped for storage efficiency (default target <= 65 KB).
 */
export async function compressImageFileToDataUrl(
  file: File,
  options: ImageCompressOptions = {}
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File yang dipilih harus berupa gambar (PNG, JPG, WebP, atau SVG).');
  }

  const maxBytes = options.maxBytes ?? 3 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(
      `Ukuran file gambar maksimal ${Math.round(maxBytes / (1024 * 1024))} MB agar tidak memenuhi penyimpanan.`
    );
  }

  // Keep lightweight SVG strictly under 25 KB
  if (file.type === 'image/svg+xml') {
    if (file.size > 25 * 1024) {
      throw new Error('Ukuran SVG maksimal 25 KB agar tidak memenuhi penyimpanan.');
    }
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Gagal membaca file SVG.'));
      reader.readAsDataURL(file);
    });
  }

  const maxOutputBytes = options.maxOutputBytes ?? 65 * 1024;
  let widthLimit = options.maxWidth ?? 640;
  let heightLimit = options.maxHeight ?? 480;
  const initialQuality = options.quality ?? 0.68;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gambar tidak dapat dimuat.'));
      el.src = objectUrl;
    });

    const encodeAt = (wMax: number, hMax: number, q: number): string => {
      const scale = Math.min(1, wMax / Math.max(img.width, 1), hMax / Math.max(img.height, 1));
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

      const webp = canvas.toDataURL('image/webp', q);
      if (webp.startsWith('data:image/webp')) {
        return webp;
      }
      return canvas.toDataURL('image/jpeg', q);
    };

    const qualitySteps = [initialQuality, 0.54, 0.42, 0.32];
    let bestDataUrl = '';

    for (let scaleRound = 0; scaleRound < 3; scaleRound++) {
      for (const q of qualitySteps) {
        const encoded = encodeAt(widthLimit, heightLimit, q);
        if (!bestDataUrl || encoded.length < bestDataUrl.length) {
          bestDataUrl = encoded;
        }
        if (encoded.length <= maxOutputBytes) {
          return encoded;
        }
      }
      widthLimit = Math.max(240, Math.round(widthLimit * 0.78));
      heightLimit = Math.max(180, Math.round(heightLimit * 0.78));
    }

    const hardMaxBytes = Math.round(maxOutputBytes * 1.4);
    if (bestDataUrl.length <= hardMaxBytes) {
      return bestDataUrl;
    }

    throw new Error(
      `Gambar terlalu kompleks (${estimateDataUrlKb(bestDataUrl)} KB setelah kompresi; batas maks ${Math.round(hardMaxBytes / 1024)} KB). Gunakan gambar beresolusi lebih kecil.`
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
