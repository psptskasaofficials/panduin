const TECHNICAL_ERROR_PATTERN =
  /permission denied|does not exist|schema cache|PGRST|JWT|duplicate key|violates .*constraint|relation "|column "|invalid input syntax|row-level security|function .*not found|failed to fetch|networkerror|load failed/i;

const NETWORK_ERROR_PATTERN =
  /failed to fetch|networkerror|load failed|network request failed|timeout|timed out/i;

/**
 * Ubah error teknis (Postgres/Supabase/network) menjadi pesan yang aman dan ramah pengguna.
 * Pesan validasi dari RPC (berbahasa Indonesia) tetap ditampilkan apa adanya.
 */
export function friendlyMessage(raw: unknown, fallback: string): string {
  const text =
    typeof raw === 'string'
      ? raw
      : raw && typeof raw === 'object' && 'message' in raw
        ? String((raw as { message?: unknown }).message ?? '')
        : '';

  if (!text.trim()) return fallback;
  if (NETWORK_ERROR_PATTERN.test(text)) {
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.';
  }
  if (TECHNICAL_ERROR_PATTERN.test(text)) {
    return fallback;
  }
  return text.trim();
}

export function friendlyError(err: unknown, fallback: string): string {
  return friendlyMessage(err, fallback);
}
