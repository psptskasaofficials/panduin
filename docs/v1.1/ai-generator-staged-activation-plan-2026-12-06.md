# PANDU TKA V1.1 — Rencana Aktivasi Bertahap Generator AI

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`

## Keputusan pemilik proyek — 6 Desember 2026 (berlaku)

AI Generator **ditunda tanpa tanggal aktivasi dan dikeluarkan dari ruang lingkup rilis V1.1**. Ini menggantikan rencana tahapan aktivasi di bawah sampai ada keputusan baru yang eksplisit.

- Generator harus tetap OFF; `V11_GENERATOR_ENABLED` harus tetap `false`.
- Tidak boleh ada pemanggilan Gemini, billing/secret baru, pilot, allowlist pengguna, atau deployment untuk generator.
- Pekerjaan kuota atomik dihentikan. Dokumen desain, adapter, dan unit test yang sudah ada dipertahankan sebagai arsip/persiapan dormant; tidak diintegrasikan ke endpoint dan tidak perlu dikembangkan lebih lanjut sekarang.
- Tidak ada migration, tabel, RPC, atau perubahan pada Supabase aktif untuk fitur generator.
- Jangan menghapus kode/dokumen persiapan yang sudah ada sebagai bagian keputusan ini.
- Pengaktifan kembali memerlukan keputusan terpisah dan peninjauan ulang biaya, keamanan, kualitas akademik, serta kesiapan operasional.

Prioritas V1.1 dialihkan ke kurasi bank soal SD/SMP Bahasa Indonesia dan Matematika, verifikasi mapping kompetensi, integrasi diagnosis, laporan hasil belajar, stabilitas aplikasi, dan efisiensi Supabase. Seluruh pekerjaan tetap di branch pengembangan; V1, `main`, dan produksi tidak disentuh.

---

## Keputusan keselamatan

Generator AI **belum diaktifkan**. Perubahan ini adalah rencana teknis untuk menyiapkan aktivasi terbatas setelah semua prasyarat lulus; bukan persetujuan untuk menyalakan generator pada produksi.

Pengaman yang harus tetap berlaku:
- `V11_GENERATOR_ENABLED` tetap `false` dan API harus fail-closed.
- Tidak ada perubahan pada generator V1, RPC V1, alur ujian V1, atau domain produksi.
- Generator hanya membuat draf untuk SD/SMP, Bahasa Indonesia/Matematika.
- Tidak ada publikasi otomatis ke bank bersama, bank ujian, atau sesi siswa.
- Draf AI tidak boleh dipakai sebagai bukti diagnosis sebelum kurasi manusia, pemeriksaan kunci, validasi mapping, dan release gate selesai.
- SMA/SMK dan mapel di luar cakupan tetap ditolak.

## Temuan implementasi saat ini

1. `supabase/functions/_shared/v1_1Flags.ts` menetapkan `V11_GENERATOR_ENABLED = false`.
2. `draft_v1_1` memeriksa flag sebelum membaca konfigurasi Gemini dan mengembalikan HTTP 409 saat flag mati.
3. Draf disimpan terpisah di `tka_ai_question_drafts` dengan status awal `generated_unreviewed`.
4. Review draf sekolah tersedia melalui `review_draft_v1_1`; status approved pada draf sekolah bukan izin masuk bank bersama atau izin diagnosis.
5. `panduin-api` membaca `GEMINI_API_KEYS` dan dapat mencoba beberapa key. Implementasi yang diperiksa belum menunjukkan pembatas biaya global, kuota atomik per sekolah/pengguna, atau circuit breaker anggaran yang dapat diverifikasi.
6. Rancangan Studio Kurasi Bank Bersama telah didokumentasikan, tetapi belum membuktikan UI/admin workflow lengkap dan pengujian browser E2E.
7. Belum ada bukti uji runtime terisolasi terhadap Edge Function dan Supabase yang mewakili konfigurasi produksi.

## Gerbang sebelum aktivasi terbatas

### Gate A — kontrol biaya dan penyalahgunaan
- Tetapkan pemilik billing Gemini, batas biaya harian/bulanan, dan notifikasi pemakaian.
- Terapkan kuota atomik server-side per sekolah dan per pengguna, serta batas global; kuota tidak boleh dihitung dari state browser.
- Terapkan circuit breaker global yang menolak permintaan baru ketika batas anggaran/kuota tercapai.
- Batasi ukuran prompt, jumlah soal per permintaan, ukuran output, durasi request, dan konkurensi.
- Retry hanya untuk kegagalan sementara yang aman; jangan melakukan retry tanpa batas atau menggandakan permintaan berbayar.
- Catat pemakaian minimal (aktor sekolah, waktu, jumlah item, hasil, estimasi token/biaya bila tersedia) tanpa menyimpan API key atau data rahasia.
- Uji permintaan paralel untuk memastikan kuota tidak dapat dilewati.

### Gate B — validasi dan keamanan generator
- Validasi sesi kurator, sekolah aktif, jenjang, mapel, framework `verified`, dan kompetensi leaf di server.
- Tolak ID framework/kompetensi yang tidak cocok dengan jenjang dan mapel sekolah.
- Parse keluaran Gemini sebagai JSON terstruktur; validasi schema, jumlah opsi, tipe jawaban, kunci, dan batas panjang sebelum penyimpanan.
- Perlakukan semua keluaran AI sebagai konten tidak tepercaya; jangan menjalankan HTML/script atau menerima instruksi dari hasil model.
- Pastikan key hanya berada di secret Edge Function; tidak pernah dikirim ke browser, log, atau respons API.
- Pastikan semua kegagalan bersifat fail-closed dan tidak menyimpan draf parsial yang tidak valid.

### Gate C — kurasi dan mutu akademik
- Setiap draf berstatus `generated_unreviewed` dan hanya dapat dibuka oleh sekolah pemiliknya.
- Kurator memeriksa stimulus, ketepatan materi, bahasa, opsi, kunci, pembahasan, usia/jenjang, bentuk soal, serta keselarasan dengan framework resmi.
- Persetujuan kurator sekolah hanya berlaku untuk ruang kerja sekolah; tidak otomatis masuk bank bersama.
- Promosi ke bank bersama harus melalui Studio Kurasi Bank Bersama dan keputusan Admin PANDU TKA yang terotorisasi.
- Soal yang belum lulus release gate atau mapping tidak boleh masuk ujian/diagnosis.

### Gate D — uji teknis dan operasional
- Unit test untuk flag OFF, scope SD/SMP, mapel, framework mismatch, malformed JSON, output tidak lengkap, timeout, rate limit, kuota, circuit breaker, dan penyimpanan draf.
- Uji otorisasi lintas sekolah, role, sesi kedaluwarsa, dan sekolah nonaktif.
- Uji beban terbatas dengan mock/stub terlebih dahulu; kemudian runtime test di proyek non-produksi terisolasi dengan batas biaya eksplisit.
- Jalankan build, lint, Edge Function type-check, migrasi disposable PostgreSQL, dan browser E2E.
- Verifikasi tidak ada regresi terhadap generator V1, portal kurator lama, bank soal, atau ujian siswa.
- Catat hasil uji aktual; jangan menyamakan mock test dengan runtime/load test Supabase.

## Tahapan aktivasi setelah semua gate lulus

1. **Tahap 0 — OFF (sekarang):** endpoint mengembalikan 409; tidak ada panggilan Gemini.
2. **Tahap 1 — internal sandbox:** hanya akun penguji yang diizinkan, di lingkungan non-produksi, dengan batas biaya kecil dan kuota ketat.
3. **Tahap 2 — pilot kurator terbatas:** hanya sekolah/kurator yang di-allowlist, tetap draf privat, pemantauan biaya dan mutu harian.
4. **Tahap 3 — perluasan bertahap:** hanya setelah evaluasi pilot terdokumentasi; tetap tidak ada publikasi otomatis.
5. **Produksi:** memerlukan keputusan rilis terpisah setelah seluruh gerbang, E2E, keamanan, dan biaya disetujui.

## Kriteria selesai untuk persiapan ini

- Generator tetap OFF secara default.
- Tidak ada secret atau biaya baru yang diaktifkan.
- Tidak ada deployment atau perubahan Supabase aktif.
- PR #11 tetap Draft dan tidak digabung.
- Daftar gerbang dan tahap aktivasi terdokumentasi untuk implementasi lanjutan.

## Status

Dokumen ini menyiapkan urutan kerja dan kriteria aktivasi. Dokumen ini tidak menyatakan bahwa kuota, circuit breaker, Studio Kurasi Bank Bersama, runtime test, atau browser E2E telah diimplementasikan/lulus.


## Catatan implementasi awal — 6 Desember 2026

Sudah ditambahkan pada branch pengembangan:

- Helper konfigurasi batas per-permintaan yang fail-closed.
- Jika `V11_GENERATOR_BUDGET_ENABLED` bukan `true`, atau batas prompt/output tidak lengkap atau tidak valid, generator menolak permintaan.
- Prompt V1.1 dibatasi oleh `V11_GENERATOR_MAX_PROMPT_CHARS`.
- Output Gemini V1.1 dibatasi oleh `V11_GENERATOR_MAX_OUTPUT_TOKENS`.
- Tes Deno untuk konfigurasi hilang/nonaktif, batas tidak valid, dan estimasi token.
- Generator feature flag utama tetap OFF.

**Batas penting:** ini baru perlindungan per-permintaan. Kuota harian global/sekolah, batas per sesi per jam, reservasi token atomik, dan circuit breaker lintas instance belum diimplementasikan. Helper estimasi token bukan pengukuran tagihan aktual dan belum boleh dipakai sebagai klaim kontrol biaya menyeluruh. Gerbang tersebut membutuhkan tabel privat dan RPC Postgres atomik yang hanya dapat dipanggil service role; migrasi belum dibuat atau diterapkan. Tidak ada runtime test terhadap Supabase aktif.

CI untuk commit implementasi `0edcaa25713b73c1cdd558da4f3e4cac6f2625cc` terdeteksi queued/pending saat catatan ini diperbarui; hasil belum dapat diklaim lulus.


## Pembaruan kuota atomik — 6 Desember 2026

Kontrak desain kuota atomik telah didokumentasikan di:
`docs/v1.1/ai-generator-atomic-quota-design-2026-12-06.md`.

Desain tersebut menetapkan reserve/settle/release yang idempotent, bucket global/sekolah/sesi, conditional update dalam satu transaksi, circuit breaker, dan pengujian paralel. **Ini masih dokumen desain; belum ada migration, tabel, RPC, atau integrasi runtime yang dibuat.**

Implementasi database ditahan karena workspace yang tersedia tidak memiliki Supabase CLI, sedangkan prosedur proyek mewajibkan migration dibuat melalui `supabase migration new`. Tidak ada SQL yang dijalankan pada project Supabase aktif dan tidak ada branch database berbayar yang dibuat. Lanjut implementasi setelah workspace CLI dan target V1.1 non-produksi tersedia.


### Adapter kuota atomik — 6 Desember 2026

- Ditambahkan `supabase/functions/_shared/v1_1GeneratorQuota.ts` sebagai adapter fail-closed untuk kontrak RPC `reserve_ai_generator_quota`, `settle_ai_generator_quota`, dan `release_ai_generator_quota`.
- Ditambahkan unit tests untuk RPC error/malformed response, input tidak valid, identitas reservasi, forwarding token aktual provider, dan release dengan alasan eksplisit.
- Adapter belum dipanggil oleh endpoint generator. Integrasi runtime ditahan sampai RPC database tersedia dan telah diuji pada database V1.1 non-produksi; ini mencegah generator berjalan tanpa kontrol kuota yang benar-benar atomik.
- Unit tests baru belum diklaim lulus karena workflow CI untuk head terbaru masih perlu diperiksa.
