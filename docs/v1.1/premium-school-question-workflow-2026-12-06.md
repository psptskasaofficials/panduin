# Workflow soal Premium sekolah — 6 Desember 2026

## Tujuan
Memberikan jalur input soal mandiri untuk sekolah berlangganan Premium, dengan review AI, persetujuan privat oleh sekolah pemilik, dan antrean pemeriksaan Admin Dinas. Persetujuan sekolah tidak memublikasikan soal ke bank bersama.

## Implementasi pada branch V1.1
- Migration `20261206150000_school_premium_question_workflow.sql` menambahkan:
  - `school_premium_subscriptions`: entitlement Premium per sekolah dengan masa aktif eksplisit.
  - `school_premium_questions`: soal privat, payload, hasil review AI, status persetujuan sekolah, dan status kurasi pusat.
  - `school_premium_question_events`: audit append-only.
- Ketiga tabel memakai RLS + FORCE RLS. Akses langsung `anon` dan `authenticated` dicabut; hanya service role yang mengakses melalui Edge Function.
- Soal terikat ke `school_id`. Endpoint sekolah selalu memfilter dengan sekolah dari sesi kurator tervalidasi; client tidak dapat memilih atau mengganti school_id.
- API menolak akses jika entitlement Premium sekolah tidak aktif atau sudah melewati tanggal akhir.
- Portal kurator memiliki tab Bank Soal Privat Premium untuk input manual, review AI, melihat hasil, dan menyetujui/menolak soal.
- Sekolah dapat mengajukan paket Premium dari portal kurator. Pengajuan tercatat sebagai `pending`; Dashboard Admin memiliki antrean soal Premium dan kontrol aktivasi/nonaktif langganan manual. Aktivasi dilakukan Admin setelah pembayaran diverifikasi; integrasi payment gateway belum dibuat.
- Admin hanya dapat meneruskan soal ke tahap kurasi bank bersama jika sekolah pemilik sudah menyetujuinya. Keputusan Admin tidak memublikasikan soal otomatis; tahap kurasi/publikasi bersama tetap terpisah.
- Penolakan Admin tidak menghapus salinan privat sekolah. Tidak ada perubahan pada bank soal V1, RPC V1, atau riwayat jawaban siswa.

## Status workflow
1. Sekolah input soal → AI mengevaluasi dan menyimpan hasil.
2. Soal masuk antrean Admin pusat dengan status antrean, tetapi belum dapat diteruskan ke bank bersama.
3. Sekolah pemilik menyetujui atau menolak pada ruang privatnya.
4. Admin Dinas menilai; jika disetujui, status hanya menjadi `approved_for_shared_curation`, bukan publikasi.
5. Entitlement Premium dicek server-side pada setiap aksi sekolah.

## Batasan yang masih berlaku
- Cakupan input tahap ini SD/SMP, Bahasa Indonesia/Matematika.
- Aktivasi paket masih manual oleh Admin setelah verifikasi pembayaran; belum ada checkout atau payment webhook.
- Soal Premium belum dipromosikan menjadi record bank soal bersama. Perlu kurasi lanjutan, validasi framework/mapping, dan release gate sebelum publikasi.
- Migration baru belum diterapkan pada Supabase aktif.
- CI harus lulus pada head terbaru sebelum perubahan dianggap tervalidasi.
- PR #11 tetap Draft, belum merge; tidak ada deployment production.

## Pengujian
- Ditambahkan `tests/sql/school_premium_question_workflow_test.sql` untuk entitlement unik, batasan RLS/grants, append-only audit, dan larangan delete soal.
- Workflow `validate-v1-1.yml` menjalankan tes pada PostgreSQL disposable.


## Integrasi portal KITAPANDU.ID — keputusan arsitektur
KITAPANDU.ID ditetapkan sebagai portal katalog, pemesanan, pembayaran manual, dan status layanan. PANDU TKA tetap menjadi sumber kebenaran untuk data sekolah, seluruh akun pengguna, autentikasi, role, entitlement, dan fitur operasional. Tidak dibuat akun sekolah kedua atau penyimpanan password PANDU TKA di portal.

Setelah pembayaran diverifikasi manual, backend portal meminta PANDU TKA mengaktifkan entitlement melalui API server-to-server yang terautentikasi dan idempotent. Browser tidak boleh mengaktifkan paket secara langsung. Untuk tahap awal, aktivasi Admin yang sudah ada di PANDU TKA tetap menjadi mekanisme operasional sampai integrasi portal selesai.

Rancangan rinci: `docs/v1.1/kitapandu-portal-integration-architecture-2026-12-06.md`.

Tidak ada perubahan kode portal KITAPANDU, database produksi, autentikasi, atau deployment sebagai bagian dari keputusan arsitektur ini.
