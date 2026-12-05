# PANDU TKA V1.1 — audit koreksi migration dan validasi Deno (15)

Tanggal: 2026-12-06

## Temuan dan perbaikan

1. Pemeriksaan migration `20261206090000_tka_ai_draft_isolated_persistence.sql` menemukan dua fungsi PL/pgSQL memakai delimiter dollar-quote yang tidak valid (`as $` dan `$;`). Keduanya telah diperbaiki menjadi `as $$` dan `$$;`.
2. Workflow `.github/workflows/validate-v1-1.yml` diperkuat dengan Deno 2 dan langkah `deno check supabase/functions/panduin-api/index.ts`.
3. Pemeriksaan awal Deno menemukan dependensi tipe transitif `npm:openai@^4.52.5` dari deklarasi runtime Supabase. Dependensi tersebut dicatat pada `deno.json`, lalu workflow menjalankan `deno install` sebelum type-check.

## Hasil CI terbaru

- Commit: `64ba282fc5bf43b674be3bea019a0ae236a1d78a`
- Workflow run: `47550092038`
- Status: **success**
- `npm ci`: lulus
- `npm run build`: lulus
- `npm run lint`: lulus (peringatan lint lama masih ada; tidak ada error)
- `deno install`: lulus
- `deno check supabase/functions/panduin-api/index.ts`: lulus

## Batas verifikasi

CI di atas membuktikan build/lint aplikasi dan pemeriksaan tipe Edge Function. CI **belum** menjalankan migration pada PostgreSQL, belum menguji trigger/RLS secara integrasi, dan belum menjalankan alur UI kurator.

Migration baru tetap hanya berada di branch. Tidak ada perubahan Supabase produksi, tidak ada deployment Edge Function, tidak ada panggilan Gemini, dan tidak ada merge ke `main`.

## Langkah berikutnya

- Uji migration dan trigger pada database non-produksi/salinan skema sebelum penerapan.
- Tambahkan contract/integration tests untuk sesi kurator, batas sekolah, framework verified, transisi review, dan audit append-only.
- Setelah kontrak stabil, hubungkan UI kurator ke jalur draf V1.1 yang terisolasi.
- Jangan membuka generator sampai kerangka resmi benar-benar diverifikasi. Keenam versi kerangka saat audit terakhir masih berstatus `draft`.

PR #11 tetap draft dan belum siap digabung.
