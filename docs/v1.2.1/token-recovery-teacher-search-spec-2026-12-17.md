# V1.2.1 — Spesifikasi Pemulihan Token dari Halaman Token

Status: rancangan implementasi, belum mengubah database atau RPC.
Branch: `feat/token-session-lifecycle-v1-2-1`

## Keputusan UX

Fitur ditempatkan di tab **Token Ujian** milik Guru, di bawah area token yang sudah ada. Tidak membuat halaman baru dan tidak menampilkan daftar seluruh murid.

Guru melakukan pencarian berdasarkan nama atau NISN (minimal 3 karakter). Hasil hanya ditampilkan setelah pencarian dijalankan dan dibatasi pada murid di sekolah/kewenangan guru yang sedang login.

Setiap hasil menampilkan:
- Nama murid dan NISN.
- Mata pelajaran dan jadwal/token terkait.
- Status: Belum mulai, Sedang mengerjakan, Terhenti/Perlu pemulihan, atau Selesai.
- Progres tersimpan di server jika tersedia (misalnya jumlah jawaban dan waktu simpan terakhir).
- Aksi **Reset Token** hanya untuk sesi yang belum final dan memang perlu dipulihkan.

Tidak menampilkan isi jawaban murid di halaman pencarian.

## Perilaku reset

1. Guru memilih satu hasil murid dan satu sesi/mapel.
2. UI menampilkan konfirmasi yang menyebut murid, NISN, mapel, dan konsekuensi reset.
3. Server memvalidasi sesi staf, peran Guru, sekolah, kepemilikan murid, token/jadwal, dan status sesi.
4. Reset hanya mengubah status penggunaan/sesi yang dipilih agar murid dapat memasukkan token kembali. Tidak menghapus identitas murid, jadwal, token bersama, hasil final, atau progres.
5. Cadangan jawaban lokal pada perangkat murid tidak dihapus oleh reset.
6. Saat token dimasukkan kembali, aplikasi memvalidasi kecocokan murid + ujian/mapel + jadwal, mengambil progres server, lalu menawarkan pemulihan cadangan lokal hanya jika skemanya cocok.
7. Jika ujian sudah final, reset ditolak dengan status `SESSION_FINALIZED`.

Reset tidak boleh menghapus atau mengubah hasil final. Reset token juga tidak boleh menjadi jalan untuk menggandakan kesempatan ujian secara tidak sengaja; aturan kesempatan tetap mengikuti aturan asesmen yang berlaku, dengan pengecualian pemulihan sesi gagal yang tercatat.

## Status pengerjaan

Status harus berasal dari data server, bukan disimpulkan dari keberadaan token atau localStorage:
- `not_started`: belum ada sesi/progres.
- `in_progress`: sesi aktif dan progres ada atau sesi sedang berjalan.
- `interrupted`: sesi belum final tetapi kedaluwarsa/terhenti/gagal dipulihkan.
- `submitted`: hasil sudah final.

UI boleh melabeli `interrupted` sebagai **Perlu pemulihan**. Jangan menampilkan status "gagal" hanya berdasarkan tidak adanya heartbeat jika aplikasi belum memiliki heartbeat yang teruji.

## Kontrak backend yang dibutuhkan

Sebelum UI memanggil backend, audit skema dan RPC aktual untuk memastikan sumber status, relasi token-jadwal-mapel, progres, dan hasil final. Jangan menebak nama tabel/kolom/RPC.

Dibutuhkan dua operasi server-side yang dibatasi berdasarkan sesi staf:
- Pencarian murid dan status pengerjaan berdasarkan query nama/NISN, dibatasi ke sekolah Guru, dengan hasil minimum dan pagination/limit.
- Reset satu sesi/penggunaan token tertentu secara atomik, idempotent, dan mencatat aktor/waktu/alasan; operasi menolak sesi final.

Jangan memberi akses langsung anon/authenticated ke tabel progres atau tabel sesi. Gunakan RPC/Edge Function berotorisasi yang sudah ada atau migration baru setelah audit dependensi dan pengujian lokal.

## LocalStorage dan pemulihan

- Jangan menghapus cadangan lokal saat reset token.
- Jangan menganggap localStorage sebagai sumber kebenaran atau bukti bahwa jawaban sudah tersimpan di server.
- Cocokkan identitas murid, ujian, mapel, jadwal, dan versi format payload.
- Jika progres server dan lokal berbeda, jangan menimpa diam-diam. Pilih progres server sebagai baseline dan tawarkan pemulihan lokal setelah validasi/konfirmasi.
- Jika browser/perangkat berbeda, cadangan localStorage perangkat lama tidak otomatis tersedia; jelaskan bahwa pemulihan lintas perangkat mengandalkan progres server.

## Batasan dan acceptance criteria

- Tidak ada daftar semua murid pada halaman Token.
- Pencarian minimal 3 karakter, hanya dalam lingkup sekolah Guru.
- Status dan progres dibaca dari server.
- Reset hanya berlaku untuk murid/sesi yang dipilih.
- Reset tidak menghapus progres lokal/server atau hasil final.
- Murid dapat memasukkan token kembali dan melanjutkan progres yang cocok.
- Submit ulang tidak membuat hasil ganda.
- Tidak mengubah kunci jawaban, grading, skor, level, maupun alur asesmen diagnosis V1.1.
- Tidak menjalankan migration pada database produksi `ylwvjdvteqsdudrhuosd`, tidak mengubah DNS, dan tidak menambah biaya.
- Uji UI, RPC, dan migration dilakukan di lingkungan lokal/preview non-produksi. Jika lingkungan database uji belum tersedia, jangan mengklaim uji integrasi lulus.

## Urutan implementasi

1. Audit schema/RPC resmi V1 dan sumber status hasil.
2. Implementasi backend pencarian terbatas dan reset aman.
3. Implementasi UI pencarian di tab Token.
4. Integrasi pemulihan localStorage/server saat token dimasukkan kembali.
5. Uji skenario gagal, sesi aktif, sesi final, retry, dan lintas perangkat.
6. Build Preview, verifikasi commit, lalu PR ke `main`.


## Checkpoint implementasi — 2026-12-17

Implementasi awal sudah ditambahkan pada branch:
- Migration `20261217190000_teacher_exam_token_recovery.sql`: RPC pencarian murid/status yang dibatasi sesi Guru dan sekolah, RPC reset sesi tertentu, tabel audit reset dengan RLS, serta pemindahan snapshot progres server dari sesi lama ke sesi baru saat token dimasukkan kembali.
- `src/components/StaffHierarchyDashboard.tsx`: kolom pencarian nama/NISN minimal 3 karakter pada tab Token Ujian, hasil hanya muncul setelah pencarian, status dan jumlah jawaban tersimpan, konfirmasi reset, dan reset tidak tersedia untuk hasil final.
- `tests/sql/teacher_exam_token_recovery_contract_test.sql`: pemeriksaan kontrak RPC, RLS audit, privilege, dan guard hasil final.
- Workflow validasi PR menjalankan pemeriksaan kontrak tersebut setelah replay migration pada PostgreSQL disposable.

Belum dijalankan:
- Build TypeScript/Vite dan lint pada runner.
- Replay migration pada PostgreSQL disposable.
- Uji integrasi RPC dengan data murid/sesi contoh.
- Uji UI melalui Cloudflare Preview.

Tidak ada migration yang diterapkan ke Supabase produksi, tidak ada DNS yang diubah, dan tidak ada merge ke `main`.


## Tambahan cakupan Admin dan Korwil — 2026-12-17

- Admin PANDU TKA (super_admin) dapat mencari lintas sekolah, dengan filter opsional Korwil dan sekolah.
- Pengawas/Korwil (supervisor) hanya dapat mencari sekolah yang memiliki relasi schools.supervisor_id = staff.id; pilihan sekolah di UI juga dibatasi ke sekolah binaannya.
- Guru dan Kepala Sekolah tetap memakai pencarian sekolah sendiri melalui RPC Guru yang sudah dibatasi sekolah.
- Pemulihan Admin/Korwil memakai RPC khusus yang memvalidasi sesi dan cakupan peran di server, bukan mempercayai filter UI.
- Reset lintas sekolah tetap menolak hasil final dan mempertahankan progres; setiap tindakan dicatat pada tabel audit pemulihan.
- UI Admin/Korwil tersedia sebagai menu Pemulihan Sesi, terpisah dari pengelolaan token sekolah.
