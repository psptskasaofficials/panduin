# Audit Integrasi Diagnosis V1.1 — pembaruan 6 Desember 2026

## Kesimpulan

Jalur diagnosis V1.1 **sudah memiliki komponen UI murid, Edge Function khusus, kontrak sesi bertoken, serta jalur submit/persistensi terpisah pada kode**. Jadi, kesimpulan audit sebelumnya bahwa tidak ada jalur V1.1 di aplikasi perlu dikoreksi: portal khusus memang sudah diimpor dan dipasang pada halaman murid.

Namun integrasi tersebut **belum siap diaktifkan atau diuji end-to-end**. UI dan Edge Function masing-masing masih dikunci feature flag, belum ada bukti bahwa skema/RPC asesmen tersedia sebagai migration rilis pada branch ini, dan mapping approved yang diperlukan belum tersedia. Tidak boleh mengaktifkan flag atau mengarahkan murid ke jalur ini sebelum blocker tersebut ditutup.

## Bukti implementasi yang ditemukan

1. `src/components/V11StudentDiagnosticPortal.tsx` mengelola mulai tes, pemulihan sesi, autosave, submit, dan tampilan hasil. Komponen memanggil Edge Function `pandu-tka-v1-1-assessment`, bukan jalur submit V1.
2. `src/App.tsx` telah mengimpor dan memasang komponen tersebut untuk Bahasa Indonesia/Matematika. Pemilihan jalur V1.1 bergantung pada `VITE_PANDU_TKA_V1_1_DIAGNOSTIC_UI === 'true'`; jika tidak aktif, aplikasi tetap menggunakan `StudentExamPortal` V1.
3. `supabase/functions/pandu-tka-v1-1-assessment/index.ts` mempunyai feature gate server `PANDU_TKA_V1_1_DIAGNOSTIC_ENABLED`. Saat nilainya bukan `true`, endpoint menolak permintaan sebelum membuat koneksi database.
4. Endpoint V1.1 memverifikasi token ujian melalui `student_verify_exam_token`, memeriksa sekolah aktif dan jenjang SD/SMP, menerbitkan token sesi asesmen acak, menyimpan hash token, serta membatasi akses berikutnya dengan token tersebut.
5. Paket soal dibentuk dari primary mapping `approved`, node leaf dari framework `verified`, release gate `content_pass`, soal aktif/official, dan bank bersama. Kelayakan diperiksa ulang sebelum soal dikirim.
6. Jawaban, sesi, event, dan hasil menggunakan nama tabel/RPC khusus V1.1. Submit diproses melalui `tka_v1_1_submit_student_assessment`, bukan RPC ujian V1.
7. Tes endpoint dan transaksi tersedia di `tests/deno/v1_1_assessment_endpoint_test.ts`, `tests/deno/v1_1_assessment_answers_test.ts`, dan `tests/sql/v1_1_transactional_submit_test.sql`.

## Temuan dan blocker

### A. Skema asesmen belum terbukti sebagai migration rilis

Pemeriksaan daftar seluruh file pada `supabase/migrations/` di branch ini belum menemukan migration yang mendefinisikan tabel `tka_v1_1_student_assessment_sessions`, `tka_v1_1_student_assessment_items`, `tka_v1_1_student_responses`, `tka_v1_1_diagnostic_results`, event asesmen, dan RPC submit/simpan yang dipanggil Edge Function.

File tes SQL disposable bukan pengganti migration aplikasi: tes yang membuat fixture sendiri hanya membuktikan perilaku pada fixture tersebut. Sebelum demo atau aktivasi, skema dan RPC harus tersedia dalam migration V1.1 yang dibuat dan diuji pada database disposable/lingkungan V1.1 khusus. Jangan menerapkannya ke project Supabase aktif V1.

### B. Belum ada soal yang memenuhi syarat diagnosis

Snapshot audit mapping terakhir mencatat belum ada primary mapping berstatus `approved`. Karena itu endpoint akan mengembalikan `NO_ELIGIBLE_QUESTIONS`; ini adalah perilaku fail-closed yang benar. Jangan mengubah status mapping secara otomatis atau melonggarkan gate untuk membuat paket tes.

### C. Dua feature flag harus tetap nonaktif

- UI: `VITE_PANDU_TKA_V1_1_DIAGNOSTIC_UI` tidak boleh diaktifkan pada build pengguna sebelum kesiapan backend dan data terbukti.
- Server: `PANDU_TKA_V1_1_DIAGNOSTIC_ENABLED` tetap nonaktif pada environment yang belum memiliki migration, RPC, dan data layak.
- Jika UI aktif tetapi server belum siap, permintaan ditolak; tidak boleh melakukan fallback diam-diam ke submit V1 setelah murid mulai mengerjakan asesmen V1.1.

### D. Ada dua implementasi aturan diagnosis

`src/lib/v1_1DiagnosticAnalysis.mjs` mempunyai unit tests untuk filter gate/framework/mapping, deduplikasi, dan minimum evidence. Akan tetapi Edge Function tidak memanggil modul tersebut; hasil submit dihitung melalui RPC SQL V1.1. Sebelum rilis, aturan pada modul JS dan SQL harus dibandingkan atau salah satunya ditetapkan sebagai sumber kebenaran agar ambang, deduplikasi, dan perlakuan jawaban kosong tidak berbeda. Unit tests modul JS saja tidak membuktikan perilaku RPC.

### E. Tombol hasil terakhir sebelumnya tidak dapat bekerja

Pada portal, tombol “Lihat hasil diagnosis terakhir” memanggil `get_latest_result` tanpa token sesi asesmen. Endpoint mensyaratkan token tersebut, sementara token baru diterbitkan setelah token ujian diverifikasi. Tombol dan handler yang tidak dapat digunakan telah dihapus. Murid yang sudah menyelesaikan tes dapat memasukkan kembali token ujian yang sama; endpoint akan memulihkan sesi selesai dan portal memuat hasil tersimpan.

## Pengamanan yang dipertahankan

- Tidak mengubah `StudentExamPortal`, RPC V1, skema/riwayat ujian V1, atau autentikasi login murid V1.
- Tidak mengubah soal, kunci, gate, mapping, atau riwayat jawaban.
- Tidak mengaktifkan generator AI, feature flag diagnosis, atau deployment.
- Tidak menjalankan migration atau query mutasi ke Supabase aktif.
- PR #11 tetap Draft dan tidak digabung.

## Urutan pekerjaan sebelum aktivasi

1. Buat migration asesmen V1.1 melalui Supabase CLI pada workspace yang tersedia dan tinjau seluruh DDL/RPC; jika CLI atau environment khusus belum tersedia, tahan pekerjaan migrasi dan jangan membuat migration manual.
2. Uji migration beserta RPC pada PostgreSQL disposable, termasuk RLS, kepemilikan hasil, token sesi, concurrency, resume, dan transaksi submit.
3. Bandingkan aturan hasil SQL dengan `v1_1DiagnosticAnalysis.mjs`; tetapkan satu sumber kebenaran dan tes kontrak yang sama.
4. Selesaikan kurasi dan keputusan mapping melalui Admin PANDU TKA secara sah. Jangan auto-approve.
5. Baru jalankan E2E pada environment V1.1 terpisah dengan akun uji, tanpa menyentuh project/produksi V1.
6. Aktifkan kedua feature flag hanya setelah seluruh tes dan pemeriksaan rilis lulus melalui keputusan aktivasi terpisah.

## Status

**BLOCKED — kode jalur UI dan Edge Function telah tersedia, tetapi kesiapan database, kelayakan bank soal, dan konsistensi aturan diagnosis belum terbukti.** UI/server flag tetap nonaktif. Audit ini merupakan inspeksi kode dan dokumen; bukan uji end-to-end terhadap Supabase.
