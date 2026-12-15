# Audit kewenangan peran PANDU TKA V1.1 — 6 Desember 2026

Branch: `feat/pandu-tka-v1-1`  
PR: #11 (Draft; belum merge)  
Baseline code: `bc772b4b7881135f58382d9ac2d333e9f6ba625c`

## Ringkasan keputusan

Audit ini membedakan fitur yang terlihat pada aplikasi, kontrak yang diuji pada PostgreSQL disposable, dan fitur yang belum boleh dianggap aktif di produksi.

## Temuan terverifikasi dari UI

### Admin PANDU TKA

- Staff role internal yang dipakai UI adalah `super_admin`.
- UI menyediakan pengelolaan Pengawas, sekolah, dan laporan lintas wilayah.
- Admin memiliki kontrol status sekolah melalui `handleToggleSchoolActive`, yang memanggil RPC `admin_manage_school_npsn` dengan aksi `toggle_active`.
- Form administrasi sekolah juga memuat nilai `is_active`.
- Teks UI masih menampilkan label lama "Admin Dinas Pendidikan" di beberapa tempat. Untuk V1.1, label yang konsisten dengan keputusan produk adalah "Admin PANDU TKA". Perubahan label ini belum dilakukan dalam audit ini agar tidak tercampur dengan audit otorisasi server.

### Pengawas

- Staff role internal: `supervisor`.
- UI menyediakan pengelolaan sekolah binaan dan Kepala Sekolah melalui RPC `supervisor_upsert_school_ks`.
- Pengawas memiliki jalur pelaporan pengawasan kepada Admin.
- UI tidak memberikan kontrol toggle status aktif sekolah kepada Pengawas.
- Batas wilayah tetap harus dijamin oleh validasi server pada RPC, bukan hanya penyaringan UI. Definisi RPC legacy belum diverifikasi menyeluruh pada audit kode ini.

### Kepala Sekolah

- Staff role internal: `headmaster`.
- UI menyediakan pengelolaan guru melalui RPC `ks_upsert_teacher`.
- Kepala Sekolah berada pada konteks sekolahnya; pembatasan school_id harus tetap ditegakkan di server.

### Guru

- Staff role internal: `teacher`.
- UI menyediakan pengelolaan data murid dan proses token ujian melalui RPC `teacher_generate_exam_token`.
- Token hanya dapat dirilis untuk jadwal yang tersedia dan mata pelajaran yang tercantum pada jadwal.
- Otorisasi akhir tetap harus diperiksa oleh server berdasarkan sesi guru, sekolah, dan jadwal.

### Orang Tua

- Komponen `ParentDashboard` sudah ada pada aplikasi saat ini.
- Akses dashboard menggunakan NISN dan kode akses orang tua melalui RPC `parent_get_dashboard`.
- Orang tua dapat melihat data perkembangan anak dan mengirim catatan pendampingan melalui `parent_submit_checkin`.
- Dengan demikian, portal yang ada bukan portal read-only murni. Hak tulis yang terlihat terbatas pada check-in pendampingan, bukan perubahan nilai atau jawaban ujian.
- Belum ditemukan bukti pada UI yang diperiksa tentang akun orang tua mandiri dengan relasi wali-anak yang diverifikasi sebagai entitas akun tersendiri.
- Untuk desain V1.1, rekomendasi tetap: akses hasil dan diagnosis anak dibatasi pada relasi wali-anak terverifikasi; check-in pendampingan boleh menjadi satu-satunya aksi tulis yang terkontrol. Jangan mengubah portal V1 yang sudah ada sebagai bagian dari pekerjaan ini.

## Status aktivasi sekolah

- UI Admin memiliki kontrol aktivasi/nonaktivasi sekolah melalui `admin_manage_school_npsn`.
- UI Pengawas tidak memiliki kontrol aktivasi sekolah.
- Rancangan login murid V1.1 menolak sekolah yang tidak aktif. Kontrak tersebut diuji melalui `tests/sql/student_login_school_active_no_token_test.sql` pada PostgreSQL disposable.
- Edge Function diagnosis V1.1 juga memeriksa `schools.is_active = true` setelah verifikasi token ujian dan sebelum memulai asesmen.
- SQL login tanpa token masih berada di dokumen draf `docs/v1.1/student-login-no-token-and-school-active-draft.sql`, bukan migration aktif. Tidak ada perubahan database aktif dilakukan.

## Hasil validasi teknis terbaru

GitHub Actions run #47630713230 pada commit `bc772b4b7881135f58382d9ac2d333e9f6ba625c` berstatus **success**:
- TypeScript dan production build.
- Lint.
- Type-check Supabase Edge Functions.
- V1.1 feature flag dan scope.
- Autentikasi Edge Function dan kepemilikan hasil.
- Isolasi endpoint sintetis 1, 5, 10, dan 20 murid.
- Serialisasi jawaban dan kompatibilitas kunci.
- Aturan diagnosis kompetensi.
- Pengujian migrasi framework, release gate, dan guard persetujuan mapping.
- PostgreSQL transactional submit, autosave, pembuatan sesi atomik, rollback, serta uji login sekolah aktif tanpa token ujian.

Pengujian ini memakai lingkungan disposable/CI, bukan database Supabase aktif dan bukan browser E2E produksi.

## Pekerjaan yang masih terbuka

1. Audit definisi server-side RPC legacy untuk memastikan Admin, Pengawas, Kepala Sekolah, dan Guru tidak dapat memalsukan ID peran atau mengakses wilayah/sekolah lain.
2. Verifikasi bahwa setiap RPC yang mengubah status sekolah hanya dapat dijalankan oleh Admin PANDU TKA.
3. Audit relasi NISN + kode akses orang tua dan rancang relasi wali-anak terverifikasi untuk V1.1 tanpa mengubah V1.
4. Konsistenkan label UI `Admin Dinas Pendidikan` menjadi `Admin PANDU TKA` pada pekerjaan UI V1.1 yang terpisah.
5. Siapkan lingkungan Supabase V1.1 terisolasi sebelum menerapkan migration atau menjalankan uji integrasi database nyata.

## Batas perubahan

- Tidak ada migration yang diterapkan ke Supabase aktif.
- Tidak ada perubahan pada `main` atau deployment produksi.
- PR #11 tetap Draft dan belum digabung.
- Generator AI tetap dinonaktifkan.
- V1 dan riwayat data murid tetap dipertahankan.
