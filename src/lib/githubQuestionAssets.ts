export interface GithubQuestionAssetResult {
  path: string;
  originalBytes: number;
  outputBytes: number;
  savedPercent: number;
  sha256: string;
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Gagal membaca hasil kompresi gambar."));
    reader.readAsDataURL(blob);
  });
}

async function encodeWebp(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) {
    throw new Error("File yang dipilih harus berupa gambar.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Ukuran gambar asli maksimal 10 MB.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Gambar tidak dapat dibaca oleh browser."));
      element.src = objectUrl;
    });

    const scale = Math.min(1, 1800 / Math.max(image.width, 1), 1800 / Math.max(image.height, 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Browser tidak mendukung pemrosesan gambar.");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.92));
    if (!blob || blob.type !== "image/webp") {
      throw new Error("Browser gagal menghasilkan WebP. Gunakan browser yang mendukung WebP.");
    }
    if (blob.size > 2 * 1024 * 1024) {
      throw new Error("Hasil WebP masih lebih dari 2 MB. Gunakan gambar sumber yang lebih ringan.");
    }
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadQuestionAssetToGitHub(file: File): Promise<GithubQuestionAssetResult> {
  const webp = await encodeWebp(file);
  const dataUrl = await readBlobAsDataUrl(webp);
  const response = await fetch("/api/question-assets", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ imageDataUrl: dataUrl }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true || typeof payload.path !== "string") {
    throw new Error(typeof payload?.message === "string" ? payload.message : "Upload gambar ke GitHub gagal.");
  }
  return {
    path: payload.path,
    originalBytes: file.size,
    outputBytes: Number(payload.sizeBytes) || webp.size,
    savedPercent: file.size > 0 ? Math.max(0, Math.round((1 - webp.size / file.size) * 100)) : 0,
    sha256: String(payload.sha256 || ""),
  };
}

/** Convert an existing embedded image (data URI) and store it in the GitHub asset repository. */
export async function uploadQuestionDataUrlToGitHub(dataUrl: string): Promise<GithubQuestionAssetResult> {
  if (!/^data:image\//i.test(dataUrl)) {
    throw new Error("Sumber gambar tertanam tidak valid.");
  }
  const response = await fetch(dataUrl);
  if (!response.ok) throw new Error("Gambar tertanam tidak dapat dibaca.");
  const blob = await response.blob();
  const file = new File([blob], "question-stimulus", { type: blob.type || "image/png" });
  return uploadQuestionAssetToGitHub(file);
}
