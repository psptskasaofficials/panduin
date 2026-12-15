interface Env {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const COOKIE_NAME = '__Host-pandu_parent_session';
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

function withoutSessionToken(session: any) {
  if (!session || typeof session !== 'object') return session;
  const safeSession = { ...session };
  delete safeSession.parent_session_token;
  return safeSession;
}

export async function onRequest({ request, env }: PagesContext): Promise<Response> {
  const method = request.method.toUpperCase();
  if (['POST', 'PATCH', 'DELETE'].includes(method) && !isSameOriginRequest(request)) {
    return responseJson({ success: false, message: 'Permintaan tidak diizinkan.' }, 403);
  }

  if (method === 'GET') {
    const token = cookieValue(request);
    if (!token) return responseJson({ success: false, message: 'Sesi wali tidak ditemukan.' }, 401);
    try {
      const session = await callSupabaseRpc(env, 'parent_get_dashboard_secure', {
        p_parent_session_token: token,
      });
      if (session?.success !== true || !session?.student) {
        return responseJson(
          { success: false, message: 'Sesi wali telah berakhir. Silakan masuk kembali.' },
          401,
          { 'Set-Cookie': clearSessionCookie() },
        );
      }
      return responseJson({ success: true, parentSession: withoutSessionToken(session) });
    } catch {
      return responseJson({ success: false, message: 'Sesi belum dapat diverifikasi. Periksa koneksi lalu muat ulang.' }, 503);
    }
  }

  if (method === 'POST') {
    let body: any;
    try { body = await request.json(); } catch {
      return responseJson({ success: false, message: 'Format permintaan login tidak valid.' }, 400);
    }
    const nisn = typeof body?.nisn === 'string' ? body.nisn.trim() : '';
    const accessCode = typeof body?.accessCode === 'string' ? body.accessCode.trim().toUpperCase() : '';
    if (!/^\d{5,20}$/.test(nisn) || !accessCode || accessCode.length > 40) {
      return responseJson({ success: false, message: 'NISN atau Kode Akses Wali tidak sesuai.' }, 400);
    }
    try {
      const session = await callSupabaseRpc(env, 'parent_login_with_code_secure', {
        p_nisn: nisn,
        p_access_code: accessCode,
      });
      const token = session?.parent_session_token;
      if (session?.success !== true || !session?.student || typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) {
        return responseJson({
          success: false,
          message: typeof session?.message === 'string' ? session.message : 'NISN atau Kode Akses Wali tidak sesuai.',
        }, 401);
      }
      return responseJson(
        { success: true, parentSession: withoutSessionToken(session) },
        200,
        { 'Set-Cookie': setSessionCookie(token) },
      );
    } catch (error) {
      return responseJson({
        success: false,
        message: error instanceof Error ? error.message : 'Gagal memverifikasi akun wali.',
      }, 503);
    }
  }

  if (method === 'PATCH') {
    const token = cookieValue(request);
    if (!token) return responseJson({ success: false, message: 'Sesi wali tidak ditemukan. Silakan masuk kembali.' }, 401);
    let body: any;
    try { body = await request.json(); } catch {
      return responseJson({ success: false, message: 'Format catatan pendampingan tidak valid.' }, 400);
    }
    const activity = typeof body?.completedActivity === 'string' ? body.completedActivity.trim() : '';
    const note = typeof body?.parentNote === 'string' ? body.parentNote.trim() : '';
    const milestoneId = typeof body?.milestoneId === 'string' ? body.milestoneId : null;
    if (!activity || activity.length > 500 || note.length > 2000) {
      return responseJson({ success: false, message: 'Isi kegiatan atau catatan pendampingan tidak valid.' }, 400);
    }
    try {
      const result = await callSupabaseRpc(env, 'parent_submit_checkin_secure', {
        p_parent_session_token: token,
        p_milestone_id: milestoneId,
        p_completed_activity: activity,
        p_parent_note: note,
      });
      if (result?.success !== true) return responseJson(result || { success: false }, 400);
      return responseJson(result);
    } catch {
      return responseJson({ success: false, message: 'Catatan pendampingan belum dapat disimpan. Periksa koneksi lalu coba lagi.' }, 503);
    }
  }

  if (method === 'DELETE') {
    const token = cookieValue(request);
    if (!token) return responseJson({ success: true }, 200, { 'Set-Cookie': clearSessionCookie() });
    try {
      await callSupabaseRpc(env, 'parent_revoke_session', { p_parent_session_token: token });
      return responseJson({ success: true }, 200, { 'Set-Cookie': clearSessionCookie() });
    } catch {
      return responseJson({ success: false, message: 'Cookie lokal dihapus, tetapi pencabutan sesi server belum terkonfirmasi.' }, 503, {
        'Set-Cookie': clearSessionCookie(),
      });
    }
  }

  return responseJson({ success: false, message: 'Metode tidak didukung.' }, 405, { Allow: 'GET, POST, PATCH, DELETE' });
}
