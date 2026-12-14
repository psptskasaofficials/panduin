interface Env {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const COOKIE_NAME = '__Host-pandu_staff_session';
const SESSION_MAX_AGE = 60 * 60 * 12;

function responseJson(body: Record<string, unknown>, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, private',
      'Pragma': 'no-cache',
      ...headers,
    },
  });
}

function cookieValue(request: Request): string | null {
  const cookieHeader = request.headers.get('Cookie') || '';
  const item = cookieHeader.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`));
  if (!item) return null;
  const value = item.slice(COOKIE_NAME.length + 1);
  return /^[a-f0-9]{64}$/i.test(value) ? value : null;
}

function setSessionCookie(token: string) {
  return `${COOKIE_NAME}=${token}; Path=/; Max-Age=${SESSION_MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;
}

function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

function isSameOriginRequest(request: Request) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

async function callSupabaseRpc(env: Env, rpc: string, args: Record<string, unknown>) {
  const url = env.VITE_SUPABASE_URL?.replace(/\/$/, '');
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Konfigurasi Supabase runtime Cloudflare belum tersedia.');
  const result = await fetch(`${url}/rest/v1/rpc/${rpc}`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(args),
  });
  const payload = await result.json().catch(() => null);
  if (!result.ok) {
    throw new Error(typeof payload?.message === 'string' ? payload.message : 'Layanan autentikasi Supabase gagal dihubungi.');
  }
  return payload;
}

export async function onRequest({ request, env }: PagesContext): Promise<Response> {
  const method = request.method.toUpperCase();

  if (method === 'POST' && !isSameOriginRequest(request)) {
    return responseJson({ success: false, message: 'Permintaan login tidak diizinkan.' }, 403);
  }

  if (method === 'GET') {
    const token = cookieValue(request);
    if (!token) return responseJson({ success: false, message: 'Sesi staf tidak ditemukan.' }, 401);

    try {
      const session = await callSupabaseRpc(env, 'staff_validate_monitoring_session', {
        p_session_token: token,
      });
      if (session?.success !== true || !session?.staff?.id || session.staff.is_active !== true) {
        return responseJson(
          { success: false, message: 'Akun Admin Manager hanya dapat digunakan melalui KITAPANDU Manage.' },
          401,
          { 'Set-Cookie': clearSessionCookie() },
        );
      }

      if (session.staff.role === 'admin_manager') {
        await callSupabaseRpc(env, 'staff_revoke_monitoring_session', { p_session_token: token }).catch(() => null);
        return responseJson({ success: false, message: 'Akun Admin Manager hanya dapat digunakan melalui KITAPANDU Manage.' }, 403, { 'Set-Cookie': clearSessionCookie() });
      }

      return responseJson({
        success: true,
        staff: session.staff,
        school: session.school || null,
        session_token: token,
      });
    } catch {
      // A transient service error must not destroy a still-valid browser cookie.
      return responseJson({ success: false, message: 'Sesi belum dapat diverifikasi. Periksa koneksi lalu muat ulang.' }, 503);
    }
  }

  if (method === 'POST') {
    let body: any;
    try {
      body = await request.json();
    } catch {
      return responseJson({ success: false, message: 'Format permintaan login tidak valid.' }, 400);
    }

    const loginId = typeof body?.loginId === 'string' ? body.loginId.trim() : '';
    const pin = typeof body?.pin === 'string' ? body.pin.trim() : '';
    if (!loginId || !pin || loginId.length > 30 || pin.length > 32) {
      return responseJson({ success: false, message: 'ID Login atau PIN tidak sesuai.' }, 400);
    }

    try {
      const result = await callSupabaseRpc(env, 'staff_login_with_pin', {
        p_login_id: loginId,
        p_pin: pin,
      });
      if (result?.success !== true || !result?.staff?.id || !/^[a-f0-9]{64}$/i.test(result?.session_token || '')) {
        return responseJson({
          success: false,
          message: typeof result?.message === 'string' ? result.message : 'ID Login atau PIN tidak sesuai.',
        }, 401);
      }

      if (result.staff.role === 'admin_manager') {
        await callSupabaseRpc(env, 'staff_revoke_monitoring_session', { p_session_token: result.session_token }).catch(() => null);
        return responseJson({ success: false, message: 'Akun Admin Manager hanya dapat digunakan melalui KITAPANDU Manage.' }, 403);
      }

      return responseJson({
        success: true,
        staff: result.staff,
        school: result.school || null,
        session_token: result.session_token,
        session_expires_at: result.session_expires_at || null,
      }, 200, { 'Set-Cookie': setSessionCookie(result.session_token) });
    } catch (error) {
      return responseJson({
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memverifikasi akun pendidik.',
      }, 503);
    }
  }

  if (method === 'DELETE') {
    if (!isSameOriginRequest(request)) {
      return responseJson({ success: false, message: 'Permintaan logout tidak diizinkan.' }, 403);
    }

    const token = cookieValue(request);
    if (!token) return responseJson({ success: true }, 200, { 'Set-Cookie': clearSessionCookie() });

    try {
      await callSupabaseRpc(env, 'staff_revoke_monitoring_session', {
        p_session_token: token,
      });
      return responseJson({ success: true }, 200, { 'Set-Cookie': clearSessionCookie() });
    } catch {
      // Clear the browser cookie even if Supabase is temporarily unavailable.
      return responseJson({ success: false, message: 'Cookie lokal dihapus, tetapi pencabutan sesi server belum terkonfirmasi.' }, 503, {
        'Set-Cookie': clearSessionCookie(),
      });
    }
  }

  return responseJson({ success: false, message: 'Metode tidak didukung.' }, 405, { Allow: 'GET, POST, DELETE' });
}
