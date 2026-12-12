# Audit kesiapan adjudikasi mapping dan autentikasi murid V1.1 — 6 Desember 2026

## Ringkasan keputusan

- Tidak ada mapping yang diubah menjadi `approved`.
- Mekanisme audit mapping saat ini mencatat referensi reviewer sebagai teks bebas; belum membuktikan identitas reviewer atau pemisahan reviewer pertama dan adjudikator kedua.
- Karena itu, hasil review yang sudah tercatat diperlakukan sebagai **rekomendasi/proposal**, bukan persetujuan independen.
- Jalur autentikasi murid sebenarnya telah memiliki sesi bertoken di database. Namun, aplikasi saat ini tidak mempertahankan token itu dalam state murid yang dipakai portal; kode login hanya menyimpan profil dan password aktif. Integrasi V1.1 harus melakukan autentikasi ulang saat masuk ke portal V1.1 dan menyimpan token hanya dalam memori portal, atau menyediakan mekanisme sesi terisolasi yang setara.
- Tidak ada perubahan database, isi soal, mapping, jawaban/riwayat siswa, RPC V1, generator, atau deployment dalam audit ini.

## Snapshot database terverifikasi

Cakupan: soal aktif SD/SMP, Bahasa Indonesia dan Matematika.

| Status gate | Jumlah |
|---|---:|
| `content_pass` | 233 |
| `hold_visual` | 57 |
| `hold_source` | 10 |
| `hold_safety` | 4 |
| **Total** | **304** |

Primary mapping:
- 298 `proposed`
- 2 `rejected`
- 0 `approved`
- 4 soal belum memiliki primary mapping
- Dari 298 proposed, 231 terkait soal `content_pass`; dua mapping rejected juga terkait soal `content_pass`. Status gate konten dan status mapping tetap merupakan dua gerbang yang berbeda.
- Predicate rilis tetap menghasilkan 0 soal eligible karena tidak ada primary mapping approved.

## Temuan mekanisme adjudikasi

Tabel yang diperiksa:
- `public.tka_question_competency_mappings`
- `public.tka_mapping_review_events`

Kolom reviewer yang tersedia adalah `reviewer_ref text`, bukan foreign key ke akun atau sesi reviewer terverifikasi. Trigger `tka_log_mapping_review_event`:
- Menulis event saat mapping dibuat atau status berubah.
- Meminta referensi reviewer dan catatan untuk status selain `proposed`.
- Tidak memvalidasi bahwa referensi reviewer mewakili identitas yang terautentikasi.
- Tidak mewajibkan adjudikator berbeda dari pengusul/reviewer sebelumnya.
- Tidak mengharuskan dua tahap persetujuan sebelum status `approved`.

Event review dilindungi trigger dari UPDATE/DELETE (append-only). Namun, append-only hanya menjaga jejak perubahan; hal itu tidak membuktikan independensi reviewer.

RLS aktif pada dua tabel mapping, tetapi `FORCE ROW LEVEL SECURITY` belum aktif. Pemeriksaan ini tidak mengubah policy/grant atau akses tabel.

### Aturan persetujuan yang harus diberlakukan sebelum approval

1. Reviewer dan adjudikator harus memiliki identitas sesi server-side yang dapat diverifikasi.
2. Sistem menyimpan identitas aktor terverifikasi (ID sesi/akun), bukan label batch sebagai identitas.
3. Adjudikator harus berbeda dari pengusul dan reviewer pertama.
4. Adjudikator memeriksa soal lengkap, stimulus/aset yang benar-benar digunakan, opsi, kunci, tuntutan kompetensi, node resmi, dan bukti sumber.
5. Persetujuan hanya berlaku untuk primary mapping yang tepat; perubahan node setelah persetujuan harus membatalkan approval dan memulai review ulang.
6. Mapping pada soal yang gate-nya belum `content_pass` tidak dapat disetujui untuk rilis.
7. Event persetujuan harus mencatat keputusan, alasan, aktor terverifikasi, waktu, dan versi bukti yang ditinjau.

Sampai identitas dan alur adjudikasi ini tersedia, semua mapping tetap `proposed` atau `rejected`. Jangan menyamakan label `reviewer_ref` dengan reviewer independen.

## Temuan autentikasi murid

Fungsi `public.student_login_and_profile(varchar, varchar)`:
- Memvalidasi kredensial melalui fungsi login legacy.
- Membuat token acak dan menyimpan digest token ke `public.student_auth_sessions`.
- Masa berlaku sesi yang dibuat adalah 12 jam.
- Mengembalikan `student_session_token` dan `student_session_expires_at` kepada pemanggil.

Tabel `student_auth_sessions`:
- RLS dan FORCE RLS aktif.
- Tidak ada policy untuk akses klien langsung.
- Pemeriksaan grant menunjukkan akses tabel hanya untuk role database internal `postgres` pada daftar yang diperiksa.

Temuan aplikasi:
- `src/App.tsx` memanggil `student_login_and_profile`, tetapi objek `studentData` yang dibangun tidak menyertakan `student_session_token`.
- Objek itu disimpan ke localStorage bersama `activePassword`; token yang dikembalikan RPC terbuang.
- `panduin-api` yang diperiksa mengautentikasi sesi kurator dan tidak boleh digunakan untuk otorisasi murid.

### Desain aman yang disarankan untuk portal V1.1

- Buat portal/komponen V1.1 terpisah; jangan mengubah alur ujian V1 atau RPC V1.
- Saat murid memasuki portal V1.1, lakukan autentikasi ulang menggunakan mekanisme login murid yang sudah ada, lalu ambil token sesi dari respons RPC.
- Simpan token hanya dalam memori portal V1.1 selama sesi aktif; jangan menaruhnya di localStorage.
- Edge Function V1.1 memverifikasi digest token terhadap `student_auth_sessions`, memastikan belum dicabut dan belum kedaluwarsa, lalu memperoleh student ID dari record server.
- Semua sesi asesmen, item, respons, dan hasil diagnosis V1.1 disimpan di tabel baru yang terisolasi dengan RLS + FORCE RLS dan akses klien langsung dicabut.
- Jangan menerima NISN sebagai bukti otorisasi, jangan mempercayai student ID dari klien, dan jangan menggunakan token kurator.

## Langkah berikutnya

1. Tetapkan skema identitas reviewer/adjudikator terverifikasi yang kompatibel dengan autentikasi staf/kurator aktif; jangan gunakan nama batch sebagai identitas.
2. Tambahkan kontrol transisi mapping di migrasi V1.1 baru setelah model identitas ditetapkan dan diuji.
3. Sediakan antrean kandidat untuk adjudikator manusia; kandidat berstatus `content_pass` didahulukan, tetapi tidak otomatis disetujui.
4. Bangun portal dan API diagnosis V1.1 terpisah dengan verifikasi token murid di atas.
5. Pertahankan generator dan diagnosis V1.1 dalam keadaan OFF sampai approval mapping yang sah, tes keamanan, integrasi, dan E2E selesai.

## Batas pekerjaan audit ini

Audit ini bersifat read-only terhadap database dan kode aplikasi. Tidak ada approval mapping, perubahan gate, perubahan kredensial, perubahan RPC V1, perubahan riwayat murid, merge, atau deployment.


## Tambahan: kandidat identitas reviewer server-side

Pemeriksaan lanjutan menemukan jalur autentikasi staf yang dapat menjadi dasar identitas reviewer:
- `staff_login_with_pin` membuat token acak dengan masa berlaku 12 jam.
- Digest token disimpan pada `staff_monitoring_sessions` bersama `staff_id`, waktu kedaluwarsa, dan status pencabutan.
- Data akun staf menyediakan ID stabil dan role (`teacher`, `headmaster`, `supervisor`, `super_admin`).
- Snapshot jumlah akun per role: 10 teacher, 7 headmaster, 2 supervisor, 1 super_admin.
- Ini lebih kuat daripada `curator_auth_sessions`, yang hanya mengikat sesi ke sekolah dan tidak menyimpan identitas individu reviewer.

Batas keamanan:
- `staff_monitoring_sessions` saat ini tidak mengaktifkan RLS dan tidak memiliki policy. Karena itu tabel ini tidak boleh dibuka ke klien; validasi token hanya boleh dilakukan oleh Edge Function server-side dengan service role, lalu mengikat token ke `staff_id` dan role akun aktif.
- Role yang berwenang menjadi reviewer pertama dan adjudikator independen belum ditetapkan secara formal. Jumlah akun saja tidak membuktikan kompetensi mata pelajaran atau kewenangan persetujuan.
- Implementasi yang direkomendasikan: Edge Function khusus memvalidasi token staf, mencatat `staff_id` sebagai aktor, membatasi role sesuai kebijakan yang ditetapkan, dan menolak adjudikasi bila `staff_id` sama dengan reviewer pertama. Jangan gunakan label `reviewer_ref` bebas sebagai bukti identitas.

Temuan ini memperjelas jalur teknis yang tersedia, tetapi belum mengubah status mapping dan belum memberi kewenangan approval pada role mana pun.


## Keputusan baru: persetujuan mapping cukup oleh Admin Dinas — 6 Desember 2026

Atas arahan pemilik proyek, alur dua reviewer/adjudikator dihapus. Alur final disederhanakan:
1. Mapping disiapkan sebagai `proposed` beserta alasan dan bukti.
2. Hanya akun staf aktif dengan role `super_admin` (Admin Dinas) yang dapat membuka antrean dan memutuskan.
3. Admin memilih `Approve` atau `Tolak`; catatan Admin opsional, dengan catatan standar otomatis bila kosong.
4. Server memvalidasi token sesi staf dan role Admin, lalu mencatat `admin:<staff_id>` pada `reviewer_ref` serta menulis event audit melalui trigger yang sudah ada.
5. Tombol hanya menampilkan primary mapping untuk soal aktif SD/SMP Bahasa Indonesia/Matematika dengan gate `content_pass` dan kerangka resmi `verified` yang cocok dengan jenjang/mapel.

Implementasi branch:
- Edge Function `panduin-api`: action `admin_list_v1_1_mapping_approvals` dan `admin_review_v1_1_mapping`.
- Komponen `src/components/V11MappingApprovalPanel.tsx`.
- Tab Admin Dinas `Approve Mapping V1.1` pada `StaffHierarchyDashboard.tsx`.
- Migration guard `20261206120000_pandu_tka_v1_1_admin_mapping_approval_guard.sql`: saat diterapkan, database menolak approval kecuali aktor adalah akun `super_admin` aktif dan semua gerbang soal/kerangka terpenuhi.

Preflight database read-only menemukan 228 kandidat yang memenuhi syarat tampil pada antrean Admin (dari 231 mapping proposed dengan gate content_pass, setelah mencocokkan node dan versi kerangka verified). Angka ini adalah antrean review, bukan approval. Tidak ada mapping yang disetujui otomatis.

Migration belum diterapkan ke database aktif. CI belum diverifikasi pada head implementasi terbaru. PR #11 tetap Draft/unmerged dan tidak ada deployment. Generator tetap disabled; tidak ada perubahan V1, soal, kunci, jawaban, atau riwayat murid.
