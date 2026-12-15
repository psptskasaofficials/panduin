interface Env {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  GITHUB_ASSET_TOKEN?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const REPOSITORY = "psptskasaofficials/panduin";
const TARGET_BRANCH = "feat/pandu-tka-v1-1";
const COOKIE_NAME = "__Host-pandu_staff_session";
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, private",
      "Pragma": "no-cache",
    },
  });
}

function isSameOrigin(request: Request) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

function readStaffCookie(request: Request) {
  const cookie = request.headers.get("Cookie") || "";
  const item = cookie.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`));
  const token = item?.slice(COOKIE_NAME.length + 1) || "";
  return /^[a-f0-9]{64}$/i.test(token) ? token : null;
}

async function validateAdminSession(env: Env, token: string) {
  const url = env.VITE_SUPABASE_URL?.replace(/\/$/, "");
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Konfigurasi Supabase runtime Cloudflare belum tersedia.");
  const result = await fetch(`${url}/rest/v1/rpc/staff_validate_monitoring_session`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ p_session_token: token }),
  });
  const payload = await result.json().catch(() => null);
  if (!result.ok || payload?.success !== true || payload?.staff?.is_active !== true) {
    return false;
  }
  return payload.staff.role === "super_admin";
}

export async function onRequest({ request, env }: PagesContext): Promise<Response> {
  if (request.method === "OPTIONS") return new Response(null, { status: 204 });
  if (request.method !== "POST") return json({ success: false, message: "Metode tidak didukung." }, 405);
  if (!isSameOrigin(request)) return json({ success: false, message: "Permintaan lintas situs ditolak." }, 403);

  const token = readStaffCookie(request);
  if (!token) return json({ success: false, message: "Sesi Admin tidak ditemukan. Silakan masuk kembali." }, 401);

  try {
    if (!(await validateAdminSession(env, token))) {
      return json({ success: false, message: "Hanya Admin aktif yang dapat menyimpan aset gambar bank soal." }, 403);
    }

    const raw = await request.text();
    if (raw.length > MAX_IMAGE_BYTES * 1.5) {
      return json({ success: false, message: "Gambar WebP melebihi batas 2 MB." }, 413);
    }

    let body: { imageDataUrl?: unknown };
    try {
      body = JSON.parse(raw);
    } catch {
      return json({ success: false, message: "Format permintaan gambar tidak valid." }, 400);
    }

    const dataUrl = typeof body.imageDataUrl === "string" ? body.imageDataUrl : "";
    const match = dataUrl.match(/^data:image\/webp;base64,([A-Za-z0-9+/]+={0,2})$/);
    if (!match) return json({ success: false, message: "File harus sudah dikonversi ke WebP." }, 415);

    const base64 = match[1];
    const binary = atob(base64);
    if (binary.length === 0 || binary.length > MAX_IMAGE_BYTES) {
      return json({ success: false, message: "Ukuran WebP harus di bawah 2 MB." }, 413);
    }
    if (
      binary.slice(0, 4) !== "RIFF" ||
      binary.slice(8, 12) !== "WEBP"
    ) {
      return json({ success: false, message: "Isi file tidak dikenali sebagai gambar WebP." }, 415);
    }

    const digest = await crypto.subtle.digest("SHA-256", Uint8Array.from(binary, (character) => character.charCodeAt(0)));
    const hash = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    const path = `public/assets/question-stimuli/${hash}.webp`;
    const githubToken = env.GITHUB_ASSET_TOKEN;
    if (!githubToken) {
      return json({ success: false, message: "Secret GITHUB_ASSET_TOKEN belum dipasang pada Cloudflare Pages." }, 503);
    }

    const apiUrl = `https://api.github.com/repos/${REPOSITORY}/contents/${path}`;
    const headers = {
      Authorization: `Bearer ${githubToken}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    };

    const existing = await fetch(`${apiUrl}?ref=${encodeURIComponent(TARGET_BRANCH)}`, { headers });
    let existingSha: string | undefined;
    if (existing.ok) {
      const file = await existing.json() as { sha?: string };
      existingSha = file.sha;
    } else if (existing.status !== 404) {
      return json({ success: false, message: `GitHub gagal memeriksa aset (HTTP ${existing.status}).` }, 502);
    }

    const write = await fetch(apiUrl, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        message: `assets: add optimized question image ${hash.slice(0, 12)}`,
        content: base64,
        branch: TARGET_BRANCH,
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    });
    const result = await write.json().catch(() => null);
    if (!write.ok) {
      return json({
        success: false,
        message: `GitHub menolak penyimpanan aset (HTTP ${write.status}). Periksa izin token dan branch V1.1.`,
      }, 502);
    }

    return json({
      success: true,
      path: `/assets/question-stimuli/${hash}.webp`,
      sha256: hash,
      sizeBytes: binary.length,
      commitSha: result?.commit?.sha || null,
    });
  } catch (error) {
    return json({
      success: false,
      message: error instanceof Error ? error.message : "Gagal menyimpan gambar ke GitHub.",
    }, 500);
  }
}
