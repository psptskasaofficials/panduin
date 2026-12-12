# PANDU TKA V1.1 — Rancangan Studio Kurator Soal

Tanggal: 6 Desember 2026
Branch: `feat/pandu-tka-v1-1`

## 1. Tujuan

Studio Kurator Soal menjadi ruang kerja terstruktur untuk menulis, memeriksa, memperbaiki, mengklasifikasikan, dan menyiapkan butir soal PANDU TKA. Fokus rilis V1.1 adalah SD dan SMP untuk Bahasa Indonesia dan Matematika.

Studio bukan generator otomatis dan bukan jalur publikasi langsung. Generator V1.1 tetap hard-disabled. Setiap soal harus melewati pemeriksaan manusia, validasi teknis, dan release gate sebelum dapat digunakan sebagai bukti diagnosis.

## 2. Pemisahan ruang kerja

Jangan satukan tiga konteks data berikut:

1. **Studio sekolah / kurator sekolah** — ruang kerja sekolah untuk menyusun draf dan mengelola soal privat sekolah. Data tetap terikat pada `school_id`; entitlement Premium berlaku hanya pada fitur Premium yang memang memerlukannya.
2. **Studio kurasi bank bersama** — ruang kerja Admin PANDU TKA untuk meninjau bank bersama, bukti konten, kerangka resmi, dan mapping kompetensi. Hak akses berasal dari sesi staf Admin yang tervalidasi server-side, bukan token kurator sekolah.
3. **Bank soal ujian/latihan yang sudah dirilis** — hanya membaca butir yang memenuhi kebijakan penggunaan masing-masing. Studio tidak boleh mengubah riwayat jawaban atau hasil ujian.

Tidak ada role Admin Dinas. Keputusan operasional bank bersama berada pada Admin PANDU TKA sesuai hak akses yang ditetapkan. Pengawas tetap berfungsi sebagai Korwil, bukan kurator bank bersama.

## 3. Cakupan dan batasan V1.1

- Jenjang: SD dan SMP.
- Mata pelajaran: Bahasa Indonesia dan Matematika.
- Framework harus `verified` dan cocok tepat dengan jenjang/mapel.
- Kompetensi target harus node leaf yang sesuai: `subkompetensi` atau `subelemen`.
- Level kognitif resmi ditautkan bila tersedia pada framework, tidak diganti label level buatan.
- Butir dengan release gate selain `content_pass` tidak boleh dirilis.
- Mapping `proposed` dan `rejected` tidak boleh dipakai sebagai bukti diagnosis.
- Mapping yang disetujui tetap tunduk pada validasi ulang server saat sesi asesmen.
- SMA/SMK, Bahasa Inggris, dan generator AI tidak masuk jalur rilis V1.1 saat ini.

## 4. Alur kerja Studio Kurasi Bank Bersama

1. **Antrean** — tampilkan soal aktif bank bersama yang berada dalam cakupan jenjang/mapel. Filter berdasarkan gate konten, status mapping, framework, bentuk soal, dan kebutuhan bukti.
2. **Pemeriksaan butir** — tampilkan stem, stimulus utuh, tabel/grafik/gambar yang tersedia, opsi, kunci, hint, pembahasan, sumber, dan riwayat revisi. Kunci hanya terlihat bagi reviewer berwenang.
3. **Validasi konten** — reviewer memeriksa akurasi materi, ketepatan kunci, kejelasan stimulus, bahasa, kesesuaian usia/jenjang, dan keselarasan dengan kerangka resmi. Skor rubrik otomatis hanya rekomendasi bantu, bukan keputusan.
4. **Perbaikan** — setiap revisi menyimpan versi sebelum/sesudah dan alasan. Perubahan kunci wajib memicu pemeriksaan ulang independen secara logis/akademik sebelum gate dapat lulus.
5. **Pemetaan kompetensi** — pilih node resmi yang paling spesifik sesuai tuntutan kognitif soal. Simpan alasan dan bukti; jangan menyetujui mapping hanya karena label/elemen terlihat mirip.
6. **Keputusan Admin** — Admin PANDU TKA menetapkan keputusan final pada mapping dan/atau status kurasi sesuai kewenangannya. Setiap keputusan memerlukan catatan dan event audit append-only.
7. **Release check** — sistem menghitung ulang kelayakan dari data sumber terkini; bukan dari status UI atau nilai rubrik.
8. **Rilis terkontrol** — butir yang lolos dapat ditandai tersedia bagi alur V1.1 sesuai kebijakan. Tidak ada promosi otomatis dari draf AI, bank privat sekolah, atau antrean Premium.

## 4A. AI-assisted competency mapping (Admin-only)

Fitur ini melengkapi AI quality curation yang sudah ada pada proses input Bank Soal. Fitur ini **bukan generator soal** dan hanya menganalisis butir yang sudah ada.

- AI membaca satu butir aktif SD/SMP Bahasa Indonesia atau Matematika yang sudah berstatus `content_pass`.
- Backend mengambil versi framework `verified` dan daftar node leaf resmi (`subkompetensi`/`subelemen`) dari database. Model hanya boleh memilih ID node dari daftar tersebut.
- Analisis mempertimbangkan stimulus, stem, opsi, kunci, hint, dan pembahasan; hasil berisi rekomendasi node, confidence, alasan, bukti tekstual, alternatif, serta catatan ketidakpastian.
- Jika bukti tidak cukup, rekomendasi wajib kosong. Node/kode yang tidak ada pada framework resmi ditolak oleh validator server.
- AI tidak menulis atau mengubah soal, kunci, mapping, status, maupun framework. Hasil analisis tidak dipersistenkan.
- Admin PANDU TKA tetap menilai bukti dan melakukan keputusan approve/reject secara manual. Hasil AI tidak dapat menekan tombol keputusan atau mengubah status.
- Jika rekomendasi AI berbeda dari mapping yang diajukan, panel memberi peringatan agar Admin tidak menyetujui mapping saat ini. Perubahan mapping harus melalui proses koreksi yang dapat diaudit.
- Aset visual tidak dianggap telah dianalisis secara visual oleh model teks. Bila kompetensi bergantung pada gambar/diagram yang tidak dapat dibaca dari data teks, AI harus menyatakan ketidakpastian dan Admin memeriksa aset aslinya.
- Endpoint hanya dapat dipanggil dengan sesi Admin tervalidasi server-side, satu soal per permintaan, prompt maksimum 24.000 karakter, dan keluaran dibatasi 1.300 token.
- Flag `V11_MAPPING_ASSIST_ENABLED` terpisah dari `V11_GENERATOR_ENABLED`. Asisten pemetaan dapat aktif sementara generator tetap `false`.

## 5. Status yang harus terlihat jelas

### Status konten
- `content_pass`
- `revised_pending_recheck`
- `hold_visual`
- `hold_source`
- `hold_safety`
- `hold_evidence` bila digunakan oleh skema gate saat ini

### Status mapping
- `proposed`
- `approved`
- `rejected`

### Status draf AI sekolah
- `generated_unreviewed`
- `in_review`
- `revision_requested`
- `approved`
- `rejected`

Status draf AI sekolah tidak sama dengan status release gate bank bersama. Status `approved` pada draf AI tidak berarti soal masuk bank bersama atau dapat dipakai untuk diagnosis.

## 6. Modul UI yang disarankan

### A. Ringkasan kerja
- Jumlah antrean per status gate.
- Mapping yang belum direview.
- Butir yang menunggu recheck.
- Filter jenjang/mapel.
- Peringatan bahwa generator tidak aktif.

### B. Antrean soal
- Pencarian berdasarkan ID soal/kode mapping/teks.
- Filter gate, mapel, jenjang, tipe soal, dan status mapping.
- Pagination server-side; jangan memuat seluruh bank sekaligus.
- Penanda eksplisit bank bersama vs bank privat sekolah.

### C. Editor dan preview
- Editor stimulus teks/tabel/grafik/gambar, stem, opsi, kunci, hint, pembahasan.
- Preview tampilan siswa yang sama dengan renderer ujian.
- Validasi bentuk jawaban untuk `pg_tunggal`, `pgk_mcma`, dan `pgk_kategori`.
- Peringatan untuk aset visual/sumber yang tidak tersedia.
- Jangan menampilkan payload internal atau kunci pada layar siswa.

### D. Pemeriksaan kerangka dan mapping
- Pohon framework terverifikasi dengan kode, label, deskripsi, dan provenance halaman sumber.
- Tampilkan hanya node yang sesuai jenjang/mapel dan node leaf yang diizinkan.
- Tampilkan alasan mapping, confidence internal bila ada, dan catatan review.
- Tombol keputusan hanya untuk sesi Admin yang tervalidasi.

### E. Riwayat dan audit
- Riwayat revisi konten, perubahan kunci, gate, mapping, dan reviewer.
- Event append-only; koreksi dilakukan dengan event baru, bukan menghapus jejak.
- Catat aktor, waktu, status sebelumnya/berikutnya, dan catatan.
- Hindari menyimpan salinan payload berulang pada setiap event bila cukup menggunakan diff/metadata perubahan.

## 7. Kontrak keamanan dan data

- Semua operasi tulis dilakukan server-side melalui Edge Function/RPC terotorisasi.
- Jangan mempercayai `staff_id`, `school_id`, role, reviewer, atau status yang dikirim browser.
- Admin harus divalidasi melalui sesi staf aktif dan role Admin PANDU TKA.
- Sesi kurator sekolah hanya boleh mengakses draf/bank privat sekolah yang berasal dari sekolah pada sesi server.
- Jangan izinkan school curator mengubah bank bersama atau menyetujui mapping global.
- Terapkan optimistic concurrency (status lama/versi harus cocok) untuk mencegah dua reviewer saling menimpa.
- Validasi input, ukuran payload, jumlah opsi, dan bentuk kunci di server.
- Semua tabel V1.1 mengikuti RLS + FORCE RLS dan akses langsung anon/authenticated tetap ditolak sesuai desain.
- Tidak ada perubahan RPC V1, tabel jawaban siswa, hasil ujian, atau data historis dalam pekerjaan Studio.

## 8. Efisiensi Supabase

- Antrean memakai pagination dan select kolom eksplisit.
- Jangan polling atau memakai Realtime untuk antrean kurator.
- Ambil audit event hanya untuk item pada halaman yang sedang dibuka.
- Simpan hanya perubahan yang benar-benar berubah; hindari menulis event autosave.
- Gunakan transaksi pendek untuk keputusan mapping/gate.
- Hindari N+1 query untuk framework, reviewer, dan audit.
- Indeks hanya pada filter dan join yang terbukti diperlukan.
- Jangan membuat tabel duplikat bank soal atau menyalin seluruh bank ke tabel Studio.
- Jangan membuat cron, queue, Redis, atau layanan berbayar pada tahap ini.

## 9. Urutan implementasi

1. Audit skema dan RPC yang sudah ada; identifikasi mana yang aman dipakai tanpa mengubah V1.
2. Tetapkan kontrak API Admin untuk daftar antrean, detail butir, riwayat, simpan revisi, dan keputusan.
3. Bangun UI antrean dan detail read-only terlebih dahulu.
4. Bangun editor revisi dengan versioning dan preview siswa.
5. Bangun panel mapping/framework dan keputusan Admin.
6. Tambahkan test otorisasi lintas sekolah/role, concurrency, transisi status, kunci jawaban, dan release predicate.
7. Jalankan seluruh CI; lakukan browser E2E di lingkungan non-produksi terisolasi.
8. Baru setelah semua gate lulus, siapkan demo V1.1 terpisah dari domain/hosting V1.

## 10. Kriteria penerimaan

- Tidak ada akses lintas sekolah melalui Studio sekolah.
- Tidak ada akses school curator ke bank bersama atau keputusan mapping global.
- Tidak ada mapping `proposed`/`rejected` yang dipakai diagnosis.
- Tidak ada soal held yang lolos release check.
- Setiap perubahan konten/kunci dapat ditelusuri.
- Preview sama dengan renderer siswa dan tidak membocorkan kunci.
- Dua reviewer/Admin bersamaan tidak dapat menimpa keputusan secara diam-diam.
- Antrean berpaginasi dan tidak menimbulkan query berulang berlebihan.
- Tidak ada perubahan V1, RPC V1, riwayat siswa, merge, atau deployment produksi.
- Generator AI tetap nonaktif sampai diaktifkan melalui keputusan terpisah.

## 11. Status implementasi

Fondasi analisis pemetaan berbantuan AI untuk Admin tersedia pada branch V1.1 sebagai endpoint read-only dan panel rekomendasi. Provider khusus fitur ini adalah Cloudflare Workers AI melalui REST API; model awal `@cf/meta/llama-3.3-70b-instruct-fp8-fast` dipilih karena mendukung JSON Mode. Provider ini terpisah dari AI kurasi input soal yang sudah ada dan tidak mengubah alur tersebut.

Konfigurasi runtime yang diperlukan pada Edge Function V1.1: `CLOUDFLARE_ACCOUNT_ID` dan `CLOUDFLARE_API_TOKEN`. Token hanya disimpan sebagai secret server-side dengan izin Workers AI yang diperlukan; tidak boleh dikirim ke browser, dimasukkan ke source control, atau menggunakan service-role key Supabase sebagai pengganti. Jika konfigurasi tidak tersedia atau kuota/provider gagal, endpoint berhenti dengan aman dan tidak mengubah soal maupun mapping. Workers AI Free menyediakan alokasi 10.000 Neurons per hari; setelah batas gratis terlampaui, permintaan pada paket Free gagal sampai kuota reset. Lihat dokumentasi resmi Cloudflare: REST API dan Pricing.

CI menambahkan tes kontrak provider yang menggunakan fetch mock; tes tidak memanggil API Cloudflare live. Run sebelumnya `47642701345` berhasil untuk commit sebelum integrasi provider. Setelah commit integrasi, validasi CI baru harus selesai sebelum perubahan dinyatakan lolos. Belum ada secret Cloudflare yang dikonfigurasi, pemanggilan live, deployment, otorisasi melalui database Supabase non-produksi, atau browser E2E. Generator soal tetap disabled.

Dokumen ini adalah rancangan implementasi, bukan klaim bahwa Studio Kurasi Bank Bersama sudah selesai. UI lama `CuratorPortal`, tab draf AI V1.1, dan workflow Premium sekolah tetap dipisahkan dari Studio kurasi bank bersama. Implementasi dilakukan bertahap pada branch `feat/pandu-tka-v1-1`; PR #11 tetap Draft dan belum digabung.
