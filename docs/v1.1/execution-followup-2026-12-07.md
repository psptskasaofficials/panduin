# Execution follow-up — 7 Desember 2026

## Hasil pemeriksaan terbaru

Branch: `feat/pandu-tka-v1-1`  
Repository: `psptskasaofficials/panduin`  
Head yang diperiksa: `5bab15d66634109cd39a960c9c6d2e9ea7b170fa`  
Target Supabase: `mpigeujogzqahwtwojiu` (`pandutka1-1`)

Workflow run `47689136108` (run #798) selesai `success`. Job `validate` dan seluruh step yang terlihat selesai sukses: build, lint, Deno type-check, feature-flag, mapping assistant/provider tests (tanpa live API), endpoint auth/ownership, concurrency smoke, answer serialization, diagnostic rules, dan SQL tests terpilih di PostgreSQL 17.

**Interpretasi:** branch build/test suite yang tercantum lulus. Ini bukan bukti full migration replay, bukan browser E2E, dan bukan bukti project hosted siap menerima migrasi.

## Koreksi status autentikasi browser

Dokumen audit 6 Desember yang menyebut PIN staf disimpan di localStorage adalah temuan historis pada versi yang diaudit. Pemeriksaan terhadap checkpoint terbaru `staff-curator-auth-contract-checkpoint-2026-12-07.md` dan `src/App.tsx` menunjukkan remediasi persistensi sudah dilakukan: payload auth lama dibersihkan dan sesi staf disimpan di React state saja; reload memerlukan login ulang. Jangan menganggap temuan localStorage lama masih merupakan kondisi kode saat ini.

Gap yang masih terkonfirmasi:
- Logout staf masih hanya membersihkan state browser; belum memanggil server-side revoke/logout.
- Definisi `staff_login_with_pin`, tabel sesi staf, dan `staff_validate_monitoring_session(text)` belum ditemukan dalam migration chain. Migration yang memberi EXECUTE ke validator hanya berisi GRANT, bukan definisinya.
- UI kurator mengharapkan workspace berbasis `p_session_token`, schedule management, dan logout; migration lama mendefinisikan workspace berbasis NPSN, sedangkan implementasi schedule/logout token belum ditemukan. Jangan mengembalikan NPSN-only sebagai jalan pintas.

## Blocker migrasi yang belum berubah

1. Target hosted V1.1 sebelumnya terverifikasi `ACTIVE_HEALTHY`, PostgreSQL 17.12, public tables 0, migration ledger 0, Edge Functions 0. Tidak ada perubahan hosted dilakukan.
2. 41 migration belum memiliki bootstrap schema operasional lengkap. Migration awal mengubah tabel yang sudah diasumsikan ada (`assessment_sessions`, `students`, `school_exam_schedules`, `exam_tokens`); migration kompetensi dan diagnosis juga bergantung pada `question_bank`, `schools`, `mapping_cycles`, dan tabel operasional lain.
3. Ada kelompok timestamp/version duplikat: `20261202` (4 file), `20261203` (4 file), `20261204193000` (2 file), `20261204194500` (2 file). Belum diubah karena urutan dan provenance harus direkonsiliasi terlebih dahulu.
4. CI menjalankan SQL test terpilih secara terpisah, bukan seluruh baseline + 41 migration secara berurutan dari database kosong dan replay kedua kalinya.
5. RPC operasional penting masih belum memiliki definisi bootstrap yang dapat diverifikasi. Inventaris nama callsite sudah ada pada `application-rpc-contract-inventory-2026-12-06.md`, tetapi signature, return shape, tabel dependensi, grants, dan authorization belum seluruhnya terbukti.
6. Sumber schema non-production yang sah belum teridentifikasi/terakses. V1 production dikecualikan dan tidak boleh dijadikan jalan pintas.

## Gerbang sebelum migrasi hosted

Semua harus lulus sebelum menjalankan DDL pada `mpigeujogzqahwtwojiu`:
- sumber baseline schema-only otoritatif dan provenance tercatat;
- seluruh objek inti, RPC, enum, extension, trigger, index, grants, RLS, dan function search_path terdefinisi;
- migration version unik dan urutan dependency disetujui;
- full clean-room replay baseline + seluruh migration pada PostgreSQL 17 berhasil dari kosong, lalu berhasil ulang pada database kosong kedua;
- test negatif auth/role/school ownership/session expiry/revocation dan privilege audit lulus;
- browser E2E untuk alur Admin → Pengawas → Sekolah/Kepala Sekolah → Guru → Murid, jadwal, token, ujian, submit, hasil/diagnostik lulus;
- framework dan mapping yang digunakan diagnostik telah diverifikasi; mapping usulan belum otomatis disetujui;
- generator tetap OFF sampai seluruh release gate soal/kompetensi disetujui.

## Batas yang tetap berlaku

- Tidak mengakses atau mengubah Supabase V1 production.
- Tidak menjalankan migration parsial ke target V1.1.
- Tidak membuat schema/RPC stub untuk memaksa test lulus.
- Tidak menyalin data pribadi murid/riwayat ujian produksi.
- Tidak merge PR #11, mengubah `main`, deploy production, atau mengubah domain.
- Tidak mengaktifkan generator AI atau memanggil provider AI berbayar.

## Keputusan saat ini

**V1.1 belum siap migrasi hosted.** CI branch lulus untuk cakupan yang ada, tetapi baseline schema, migration chain replay, dan kontrak autentikasi/RPC masih menjadi blocker. Lanjutkan repository-only sampai semua gerbang di atas dapat dibuktikan.
