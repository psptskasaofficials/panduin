# Audit kompatibilitas signature RPC V1.1 — 6 Desember 2026

## Ruang lingkup dan metode

Audit membandingkan pemanggilan `supabase.rpc(...)` pada UI/Edge Function dengan definisi `CREATE FUNCTION` yang ditemukan di 41 file `supabase/migrations/`. Temuan di bawah adalah bukti statis dari branch `feat/pandu-tka-v1-1`, bukan hasil eksekusi database. “Tidak ditemukan” berarti tidak ada definisi di chain migration yang diperiksa; bukan klaim tentang sumber eksternal di luar repository.

## Ketidakcocokan signature yang terkonfirmasi

| RPC | Definisi dalam migration | Callsite aktif | Penilaian |
|---|---|---|---|
| `staff_get_governance_data` | `(p_staff_id uuid)` — migration `20261201_hierarchical_reporting_monitoring_schedule_alignment.sql` | `StaffHierarchyDashboard.tsx` mengirim `p_session_token` | Tidak kompatibel: nama argumen dan kontrak autentikasi berbeda. |
| `staff_get_monitoring_overview` | `(p_staff_id uuid)` — migration `20261201_hierarchical_reporting_monitoring_schedule_alignment.sql` | `MonitoringAnalyticsView.tsx` mengirim `p_session_token` | Tidak kompatibel. |
| `staff_get_question_preview` | `(p_staff_id uuid, p_question_ids text[])` — migration `20261202_question_bank_security_and_preview_rpc.sql` | `MonitoringAnalyticsView.tsx` mengirim `p_session_token` dan `p_question_ids` | Tidak kompatibel pada argumen identitas aktor. |
| `curator_get_workspace` | `(p_npsn character varying)` — migration `20261202_curator_access_message_update.sql` | `CuratorPortal.tsx` dan `panduin-api/index.ts` mengirim `p_session_token` | Tidak kompatibel; definisi lama mengidentifikasi sekolah lewat NPSN, sedangkan jalur aktif mengharapkan sesi kurator. |

### Catatan keamanan

- Tiga RPC staf di atas menggunakan `p_staff_id` pada definisi lama, sedangkan UI yang diperiksa sudah mengirim token sesi pada beberapa callsite. Jangan menyelesaikan mismatch dengan sekadar mengganti nama argumen atau mempercayai ID browser. Kontrak baru harus memvalidasi token sesi, status aktif, role, dan scope di server.
- `curator_get_workspace(p_npsn)` tidak boleh dipakai sebagai pengganti autentikasi sesi. Edge Function sekarang memvalidasi workspace dengan token; kontrak server harus memvalidasi hash token pada `curator_auth_sessions`, masa berlaku, pencabutan, dan keterikatan ke sekolah.
- Jangan menambahkan overload kompatibilitas yang mempertahankan akses berdasarkan ID/NPSN tanpa autentikasi. Tetapkan kontrak tunggal yang aman, lalu sesuaikan callsite terkontrol.

## Temuan definisi dan dependensi tambahan

1. `staff_validate_monitoring_session(text)` belum memiliki definisi di migration yang diperiksa. Migration `20261204200000_allow_edge_service_role_to_validate_staff_session.sql` hanya memberikan `GRANT EXECUTE`; Edge Function `panduin-api/index.ts` memanggilnya untuk validasi Admin/staf. Ini blocker autentikasi untuk endpoint terkait.
2. `admin_generate_curator_pin` telah disesuaikan di migration `20261204194500_curator_pin_generation_requires_admin_session.sql` menjadi `(p_admin_session_token text, p_school_id uuid)`; callsite Edge Function mengirim dua argumen yang cocok. Fungsi ini melakukan validasi sesi Admin di dalam SQL. Pemanggilan tambahan ke `staff_validate_monitoring_session` tetap belum terpenuhi.
3. `curator_login_with_access(p_npsn, p_credential, p_login_method, p_author_name)` cocok dengan callsite login kurator yang diperiksa.
4. `curator_submit_draft` memiliki definisi pada migration `20261202_curator_subsystem_npsn_and_independent_practice.sql`; callsite Edge Function menggunakan kontrak berbasis NPSN dan metadata draft.
5. `curator_manage_practice_schedule` dan `curator_logout` dipanggil UI, tetapi definisinya tidak ditemukan pada migration chain yang diperiksa.
6. `student_login_and_profile` masih hanya ditemukan pada draft non-migration `docs/v1.1/student-login-no-token-and-school-active-draft.sql`; jangan anggap tersedia pada bootstrap.
7. `student_complete_official_exam` yang didefinisikan migration menerima `p_final_level`, `p_score_pct`, dan `p_answers_audit` dari caller. Karena browser callsite mengirim data tersebut, hasilnya tidak boleh dianggap sebagai bukti diagnosis yang tepercaya. Jalur diagnosis V1.1 harus tetap menggunakan Edge Function dan RPC server-only yang melakukan scoring di server.

## Status kompatibilitas

- **Cocok pada signature yang diperiksa:** `curator_login_with_access`, `admin_generate_curator_pin`, serta `supervisor_manage_cycle` pada callsite yang menggunakan `p_supervisor_id` dan argumen siklus yang sesuai.
- **Tidak cocok:** tiga RPC staf berbasis `p_staff_id` yang sekarang dipanggil dengan `p_session_token`, dan `curator_get_workspace` yang didefinisikan berbasis NPSN tetapi dipanggil berbasis token.
- **Definisi belum ditemukan:** `staff_validate_monitoring_session`, `curator_manage_practice_schedule`, `curator_logout`, serta beberapa RPC auth/hierarchy/student/parent yang sudah tercatat pada inventory aplikasi.

## Keputusan dan tindak lanjut

1. Buat kontrak autentikasi sesi staf yang tunggal dan terverifikasi; refactor semua RPC staf terdampak agar menerima token sesi atau dipanggil hanya melalui Edge Function yang telah memvalidasi sesi.
2. Buat kontrak workspace kurator berbasis token sesi, bukan NPSN mentah; verifikasi hash, expiry, revoked_at, dan school_id.
3. Rekonstruksi definisi RPC yang belum ada dari perilaku aplikasi dan aturan domain, bukan stub. Setiap mutasi harus mengikat actor ke sesi dan role/scope server-side.
4. Tambahkan integration tests yang memanggil signature final dari client/Edge Function aktual, termasuk kasus token invalid, expired, revoked, role salah, dan lintas sekolah.
5. Setelah kontrak stabil, lakukan replay penuh baseline + 41 migration pada PostgreSQL disposable kosong.

**Tidak ada database yang diubah.** Project target `mpigeujogzqahwtwojiu` tetap harus kosong sampai semua gerbang clean-room terpenuhi. V1 production, deployment, domain, dan AI Generator tidak disentuh.
