# PANDU TKA V1.1 — Kontrak Kuota Atomik Generator AI

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`

## Status dan batas perubahan

Dokumen desain implementasi. **Belum ada tabel, RPC, atau perubahan database yang dibuat atau diterapkan.** Generator tetap OFF. Tidak ada perubahan pada proyek Supabase aktif, V1, RPC V1, atau produksi.

Alasan: workspace saat ini tidak menyediakan Supabase CLI. Skill Supabase mewajibkan pembuatan migration melalui `supabase migration new`; karena itu migration SQL tidak dibuat secara manual. Implementasi DDL baru boleh dimulai setelah workspace/CLI dan target database V1.1 non-produksi tersedia serta terverifikasi.

## Tujuan

Mencegah pemakaian generator melewati batas akibat request paralel, beberapa instance Edge Function, retry, atau manipulasi browser. Seluruh keputusan kuota berada di Postgres dan dipanggil dari Edge Function menggunakan secret server-side.

## Model data minimal

Gunakan schema privat yang tidak diekspos Data API, misalnya `private`.

### 1. `private.ai_generator_quota_buckets`

Satu baris per scope dan jendela waktu:

- `scope`: `global_day`, `school_day`, atau `session_hour`.
- `scope_key`: nilai tetap `global`, UUID sekolah, atau UUID sesi sesuai scope.
- `window_start`: awal jendela UTC yang telah dibakukan.
- `token_limit`: batas token reservasi + pemakaian.
- `request_limit`: batas request bila berlaku.
- `reserved_tokens`, `consumed_tokens`, `request_count`.
- `updated_at`.

Primary key: (`scope`, `scope_key`, `window_start`). Tambahkan CHECK agar semua counter dan limit tidak negatif. Jangan menyimpan satu baris per token atau per jawaban.

### 2. `private.ai_generator_reservations`

Satu baris per operasi generator:

- `request_id` UUID unik sebagai idempotency key.
- `school_id`, `session_id`, `actor_id`.
- `reserved_tokens`, `actual_input_tokens`, `actual_output_tokens`.
- `status`: `reserved`, `settled`, `released`, atau `expired`.
- `created_at`, `settled_at`, `expires_at`.

Simpan metadata minimal saja; jangan menyimpan prompt lengkap, jawaban siswa, API key, atau secret di ledger kuota. Indeks hanya pada `request_id` (unique), status/expiry untuk rekonsiliasi terbatas, dan foreign key yang benar-benar diperlukan.

### 3. `private.ai_generator_control`

Satu baris konfigurasi global: `enabled`, `circuit_open_until`, `daily_token_limit`, `daily_request_limit`, `updated_at`. Nilai awal harus OFF dan limit belum dikonfigurasi. Tidak ada default yang diam-diam mengaktifkan layanan.

## Kontrak RPC atomik

Semua fungsi berada di schema privat, tidak dapat dipanggil oleh `anon` atau `authenticated`, dan hanya dapat dieksekusi oleh service role dari Edge Function. Tidak ada akses tabel langsung dari browser.

### `reserve_ai_generator_quota(request_id, school_id, session_id, actor_id, estimated_tokens)`

Dalam satu transaksi:

1. Tolak jika generator OFF, circuit breaker terbuka, konfigurasi limit kosong/tidak valid, sekolah tidak aktif, atau konteks otorisasi tidak valid. Validasi sekolah/aktor tetap dilakukan di API; RPC memeriksa referensi identitas yang diperlukan.
2. Periksa `request_id`. Jika sudah ada, jangan menambah counter lagi; kembalikan status reservasi yang sudah ada (idempotent).
3. Hitung jendela UTC untuk global harian, sekolah harian, dan sesi per jam.
4. Upsert/lock bucket dalam urutan deterministik: global → sekolah → sesi. Setiap perubahan counter memakai conditional update yang hanya berhasil bila `consumed_tokens + reserved_tokens + estimated_tokens <= token_limit` dan `request_count < request_limit`.
5. Bila satu scope gagal, batalkan seluruh transaksi. Tidak boleh ada reservasi parsial.
6. Catat reservation dan increment request counter sekali saja. Kembalikan hasil `allowed/denied`, alasan terkode, dan reservation id; jangan mengembalikan detail internal sensitif.

Urutan lock konsisten mengurangi deadlock. Conditional update/row lock harus menjadi otoritas; jangan melakukan pola SELECT counter lalu UPDATE terpisah tanpa lock.

### `settle_ai_generator_quota(request_id, actual_input_tokens, actual_output_tokens)`

- Hanya reservation berstatus `reserved` yang dapat diselesaikan.
- Idempotent: pemanggilan kedua tidak boleh menggandakan pemakaian.
- Lepaskan nilai reserved dan tambahkan actual tokens ke seluruh bucket yang terkait.
- Bila pemakaian aktual melampaui reservasi, lakukan conditional increment untuk selisih. Jika limit sudah terlampaui, catat overrun dan buka circuit breaker untuk request berikutnya; jangan menghapus fakta pemakaian aktual.
- Simpan angka aktual dari metadata provider bila tersedia. Estimasi lokal tidak boleh disebut sebagai tagihan aktual.

### `release_ai_generator_quota(request_id, reason)`

- Hanya reservation yang belum diselesaikan yang dapat dilepas.
- Idempotent dan tidak boleh mengurangi consumed usage.
- Dipakai hanya bila dipastikan request provider belum menghasilkan pemakaian berbayar, atau provider mengonfirmasi tidak ada pemakaian.

## Timeout dan retry

- Reservation mempunyai TTL pendek yang dikonfigurasi; expiry bukan bukti bahwa provider tidak menagih.
- Jangan otomatis mengembalikan reserved tokens dari reservation yang timeout sebelum status request provider dipastikan. Rekonsiliasi status dilakukan secara eksplisit agar timeout jaringan tidak membuka celah pemakaian.
- Satu `request_id` dipertahankan sepanjang retry untuk operasi logis yang sama.
- Retry provider dibatasi dan hanya untuk error sementara yang aman. Jangan retry otomatis pada timeout ambigu tanpa idempotency provider atau pemeriksaan status.
- Tidak boleh ada fallback ke generator V1 saat kuota V1.1 ditolak.

## Circuit breaker

Buka breaker saat salah satu terjadi:

- Global daily token/request limit tercapai.
- Overrun aktual menyebabkan batas global terlampaui.
- Error provider berulang melewati ambang konfigurasi.
- Admin mematikan kill switch.

Saat terbuka, semua request baru ditolak sebelum panggilan Gemini. Reset hanya oleh proses/otoritas server yang eksplisit; jangan reset otomatis hanya karena Edge Function restart. Semua perubahan breaker dicatat dengan actor dan alasan.

## Batas token bukan batas uang

Token budget membatasi konsumsi berdasarkan token, bukan menjamin batas USD. Harga provider, tokenisasi, retry, dan biaya lain dapat berubah. Sebelum pilot harus ada billing owner, batas biaya di sisi provider bila tersedia, notifikasi, serta batas token internal yang lebih konservatif. Jangan mengklaim biaya terkunci hanya dari estimasi token.

## Efisiensi Supabase

- Hanya 2 tabel transaksi utama + 1 baris kontrol; tidak ada event per token.
- Satu reserve dan satu settle/release per operasi generator.
- Gunakan satu RPC transaksional untuk seluruh scope; hindari round-trip per bucket dari Edge Function.
- Tidak memakai Realtime, polling, cron, Redis, atau tabel agregat harian tambahan pada tahap awal.
- Gunakan indeks sesuai primary/unique key dan query expiry; evaluasi query plan sebelum pilot.
- Retensi reservation selesai harus terbatas dan terdokumentasi; jangan menghapus bucket aktif atau data audit yang dibutuhkan untuk rekonsiliasi.

## Keamanan

- Schema privat, bukan schema Data API.
- RLS tetap diaktifkan sebagai defense-in-depth untuk tabel privat; tidak ada policy pengguna akhir.
- Revoke EXECUTE dari PUBLIC, anon, authenticated; grant hanya service_role.
- Fungsi privileged harus berada di schema privat, memakai search_path yang dikunci, validasi argumen, dan hanya menjalankan operasi kuota yang sempit. Tinjau ulang apakah SECURITY DEFINER benar-benar diperlukan; jangan menggunakannya untuk menutupi kesalahan permission.
- Jangan gunakan user_metadata/JWT user-editable sebagai sumber role.
- Secret Gemini hanya di Edge Function secret.
- Audit perubahan konfigurasi/breaker, bukan setiap autosave atau setiap token.

## Pengujian wajib sebelum aktivasi

1. Dua puluh atau lebih request paralel pada limit kecil: total reservasi tidak pernah melewati limit.
2. Request yang sama dipanggil dua kali: counter hanya naik sekali.
3. Salah satu bucket penuh: tidak ada counter di bucket lain yang tertinggal.
4. Dua sekolah berbeda: kuota sekolah terisolasi, tetap tunduk pada global.
5. Session-hour rollover dan UTC day rollover benar.
6. Settle/release berulang tidak menggandakan atau mengurangi pemakaian.
7. Timeout ambigu tidak melepaskan reservasi secara keliru.
8. Actual > reserved membuka breaker/menolak request baru sesuai kebijakan.
9. Caller anon/authenticated tidak dapat membaca tabel atau menjalankan RPC.
10. Generator OFF atau konfigurasi hilang selalu fail-closed.
11. Uji integrasi pada proyek V1.1 non-produksi; mock test saja tidak cukup.

## Urutan implementasi

1. Siapkan workspace dengan Supabase CLI dan verifikasi project_ref non-produksi V1.1.
2. Buat migration menggunakan `supabase migration new ai_generator_atomic_quotas`.
3. Implementasikan schema, constraints, RPC, grants, dan tests dalam migration/branch terisolasi.
4. Jalankan migration pada database disposable/non-produksi; jalankan security/performance advisors.
5. Integrasikan reserve → Gemini → settle/release di `draft_v1_1`, dengan cleanup aman untuk exception dan timeout.
6. Jalankan concurrency/integration tests dan verifikasi metrik.
7. Tetap OFF sampai Gate A–D disetujui terpisah.

## Sumber acuan yang diperiksa

- Supabase Postgres Roles: https://supabase.com/docs/guides/database/postgres/roles
- Supabase Edge Function rate limiting: https://supabase.com/docs/guides/functions/examples/rate-limiting
- Supabase changelog: https://supabase.com/changelog?tags=edge+functions
- Catatan changelog relevan: Supabase memiliki limit untuk recursive/nested Edge Function calls; itu bukan kuota bisnis global/sekolah dan tidak menggantikan transaksi atomik Postgres.
