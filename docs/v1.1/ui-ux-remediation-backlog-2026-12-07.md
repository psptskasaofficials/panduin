# PANDU TKA V1.1 — UI/UX remediation backlog
Tanggal pencatatan: 2026-12-07
Branch acuan: `feat/pandu-tka-v1-1`

Dokumen ini mencatat temuan tampilan dan pengalaman pengguna yang dilaporkan pada pemeriksaan langsung. Temuan belum dianggap selesai hanya karena sudah masuk backlog; setiap item harus diverifikasi melalui implementasi dan pengujian.

## P0 — Stabilitas layar, kejelasan status, dan kontrak data

- [ ] **P0.1 — Audit dan migrasikan 42 call-site RPC ke kontrak `*_secure`.** (BLOCKED: audit 2026-12-07 menemukan 42 RPC unik/55 pemanggilan, tetapi belum ada definisi fungsi `*_secure` pada 41 migrasi. Lihat `secure-rpc-callsite-audit-2026-12-07.md`; tidak aman melakukan rename sampai kontrak dan implementasi server tersedia.)
  - Cakupan yang dilaporkan: login wali, Monitoring, Bank Soal, dan tab Mapping.
  - Inventarisasi seluruh 42 pemanggilan, cocokkan signature/argumen/hasil dan hak akses dengan definisi SQL serta Edge Function.
  - Jangan mengganti nama pemanggilan secara massal tanpa memastikan fungsi secure benar-benar tersedia dan otorisasi server-side sesuai.
  - Uji role, kepemilikan data, sekolah, dan kondisi akses ditolak.
- [x] **P0.2 — Normalisasi pesan error untuk pengguna.** (Implementasi awal pada login, wali, staf, kurator, Monitoring, Bank Soal, Premium, Mapping, dan laporan; verifikasi manual tetap diperlukan.)
  - Jangan tampilkan pesan teknis mentah seperti `permission denied for function parent_get_dashboard` atau `Edge Function returned a non-2xx status code`.
  - Tampilkan pesan berbahasa Indonesia yang menjelaskan tindakan berikutnya, tanpa membocorkan detail internal.
  - Sediakan tombol **Coba lagi** untuk kegagalan yang dapat dicoba ulang; jangan menawarkan retry untuk kesalahan permanen/otorisasi tanpa penjelasan.
  - Catat detail teknis hanya di log diagnostik yang aman.
- [x] **P0.3 — Beri batas waktu pada status loading prioritas Monitoring dan Bank Soal.** (Timeout 15 detik, skeleton, error state, dan tombol Coba lagi. Area lain masih perlu audit terpisah.)
  - Prioritas: “Memuat data pemantauan murid...” dan “Memuat Bank Soal...”.
  - Tambahkan timeout, penanganan gagal, skeleton saat memuat, dan tombol coba lagi bila sesuai.
  - Pastikan state loading selalu berakhir pada sukses, kosong, atau gagal; tidak boleh menggantung.
- [x] **P0.4 — Bedakan data kosong dari kegagalan pemuatan.** (Monitoring menampilkan error saat gagal dan empty state hanya setelah hasil sukses; Bank Soal juga memisahkan error dari hasil kosong.)
  - Hindari angka seperti “0 Murid / 0 Butir” tanpa konteks.
  - Tampilkan empty state eksplisit, misalnya “Belum ada data pemantauan untuk filter ini”, hanya setelah query sukses dan hasilnya memang kosong.
  - Jika query gagal, tampilkan state gagal, bukan angka nol.
- [ ] **P0.5 — Selaraskan kredensial demo dengan perilaku login aktual.** (UI kini menyatakan kata sandi awal akun murid menggunakan NISN; literal `PANDU26` tidak ditemukan di source. Keberadaan/keaktifan akun demo tetap perlu diverifikasi di lingkungan demo.)
  - Temuan laporan: kredensial `PANDU26` ditolak; NISN disebut sebagai nilai yang benar.
  - Telusuri sumber kredensial demo, panduan UI, seed/test, dan alur login sebelum mengubahnya.
  - Hapus konsep “password default = NISN” jika tidak sesuai desain autentikasi yang disetujui; jangan membuat kredensial demo yang melemahkan keamanan.
  - Dokumentasikan kredensial demo hanya pada lingkungan demo/test, bukan produksi.

## P1 — Navigasi, responsivitas, aksesibilitas, dan SEO

- [x] **P1.1 — Rapikan tab bar dashboard pada layar HP.** (Navigasi Admin, Pengawas, Kepala Sekolah, dan Guru dibuat scroll horizontal dengan target sentuh minimal 44px; cek manual pada perangkat fisik masih diperlukan.)
  - Ganti deretan tab yang menyebabkan banyak baris dengan scroll horizontal yang ringkas atau dropdown yang mudah dijangkau.
  - Tinjau temuan ukuran tombol 36px, `min-w-165px`, dan “Menu Report” yang melebar hingga 344px.
  - Pastikan tidak ada overflow horizontal pada viewport kecil.
- [x] **P1.2 — Tingkatkan target sentuh dan keterbacaan.** (Target tab dashboard minimal 44px dan semua kelas teks 10px/11px pada komponen aplikasi dinaikkan menjadi minimal 12px.)
  - Target sentuh interaktif minimal 44px.
  - Ukuran teks label, catatan, dan badge minimal 12px, dengan hierarki yang konsisten.
  - Periksa kontras dan pemotongan teks pada layar kecil.
- [x] **P1.3 — Pisahkan navigasi publik dari dashboard.** (Beranda, Studio Kurator, dan Pemberitahuan hanya ditampilkan saat belum login.)
  - Setelah pengguna masuk ke dashboard, jangan campurkan tautan Beranda, Studio Kurator, dan Pemberitahuan publik di navigasi dashboard.
  - Tetapkan navigasi dashboard sesuai peran; sediakan jalur kembali ke area publik secara eksplisit bila diperlukan.
- [ ] **P1.4 — Perbaiki aksesibilitas kontrol dan umpan balik.** (Sebagian error/sukses sudah memakai `aria-live`, dan kontrol login diberi label programatis; audit keyboard/fokus serta seluruh select/input belum selesai.)
  - Tambahkan `aria-live` untuk status error/sukses dan perubahan status yang penting.
  - Pastikan setiap select/input memiliki label programatis dan instruksi yang jelas.
  - Verifikasi navigasi keyboard, fokus terlihat, dan nama aksesibel tombol “Coba lagi”.
- [x] **P1.5 — Lengkapi metadata SEO untuk `app.kitapandu.id`.** (Bahasa Indonesia, title, description, Open Graph, theme-color, dan robots metadata ditambahkan; belum melakukan deploy.)
  - Tetapkan `lang="id"`.
  - Lengkapi title, meta description, Open Graph, dan robots sesuai kebijakan halaman.
  - Pastikan halaman aplikasi yang memerlukan autentikasi atau memuat data privat tidak diindeks; jangan memasang robots yang membuka area privat.

## P1 — Efisiensi pemanggilan data

- [x] **P1.6 — Hilangkan RPC duplikat pada tab Monitoring.** (Request overview yang masih berjalan dideduplikasi agar effect berulang tidak memicu RPC paralel.)
  - Temuan laporan: `staff_get_monitoring_overview` dipanggil empat kali saat tab dibuka.
  - Telusuri lifecycle komponen, efek React, dependency, dan jalur refresh.
  - Deduplicasi request dan cache hasil seperlunya tanpa menampilkan data stale setelah filter/peran berubah.
  - Tambahkan pengujian yang memastikan jumlah pemanggilan sesuai perilaku yang diharapkan.

## P0 — Pemeriksaan keamanan regresi

- [ ] **P0.S1 — Pastikan kredensial staf tidak kembali tersimpan plaintext.**
  - Laporan awal menemukan `staffCreds` pada `pandu_tka_auth_v1`.
  - Remediasi branch yang sudah tercatat memindahkan sesi staf ke memori dan membersihkan payload lama; PIN dan bearer token tidak boleh dipulihkan dari localStorage.
  - Pertahankan tes regresi untuk memastikan `staffCreds` dan token staf tidak pernah ditulis kembali ke storage.
  - Periksa juga token kurator: harus tetap memory-only dan nilai legacy sessionStorage dibersihkan.
  - Catatan: memory-only mengurangi persistensi, tetapi bukan perlindungan terhadap XSS. Siklus sesi server-side dan revokasi tetap menjadi pekerjaan keamanan terpisah.

## Kriteria selesai

- Setiap item memiliki perubahan kode yang ter-review, pengujian otomatis yang relevan, dan pemeriksaan manual pada desktop serta viewport HP.
- State loading, kosong, gagal, dan sukses dapat dibedakan.
- Tidak ada error teknis mentah yang tampil kepada pengguna.
- Semua RPC secure memiliki implementasi dan pemeriksaan otorisasi server-side; tidak ada penggantian call-site ke fungsi yang belum tersedia.
- Tidak ada kredensial atau bearer token staf/kurator yang ditulis ke localStorage/sessionStorage.
- SEO tidak mengindeks halaman privat.
- Tidak ada perubahan ke `main`, merge PR, deployment, DNS/domain, database V1 produksi, atau aktivasi generator sebagai bagian dari backlog ini tanpa persetujuan terpisah.
