const TECHNICAL_ERROR_PATTERNS = [
  /permission denied/i,
  /edge function returned a non-2xx/i,
  /postgresterror/i,
  /failed to fetch/i,
  /fetch failed/i,
  /jwt/i,
  /sqlstate/i,
  /stack trace/i,
];

export function toUserFacingError(error: unknown, fallback = 'Terjadi kendala saat memuat data. Silakan coba lagi.') {
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (!message || TECHNICAL_ERROR_PATTERNS.some((pattern) => pattern.test(message))) {
    return fallback;
  }
  // Never expose long server messages or implementation details in the interface.
  if (message.length > 180 || /\b(public|auth|storage)\.[a-z_]+/i.test(message)) {
    return fallback;
  }
  return message;
}

export function withTimeout<T>(promise: PromiseLike<T>, timeoutMs = 15000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timeout = window.setTimeout(
      () => reject(new Error('Permintaan melewati batas waktu. Silakan coba lagi.')),
      timeoutMs,
    );
    promise.then(
      (value) => {
        window.clearTimeout(timeout);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timeout);
        reject(error);
      },
    );
  });
}
