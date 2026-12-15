# Rancangan database hemat sumber daya — PANDU TKA V1.1

Tanggal: 6 Desember 2026  
Status: rancangan untuk branch `feat/pandu-tka-v1-1`; belum diterapkan ke Supabase.

## 1. Sasaran

Database harus tetap responsif ketika banyak siswa mengerjakan ujian bersamaan, tanpa menambah layanan berbayar atau membuat duplikasi data yang tidak perlu. Optimasi dilakukan pada jumlah operasi tulis, ukuran payload, indeks, pola baca, dan retensi. Keutuhan jawaban, hasil, serta riwayat belajar tetap menjadi prioritas.

Batasan:
- Tidak mengubah skema, RPC, data, atau konfigurasi V1/production.
- Tidak menerapkan migration ke project Supabase bersama.
- Tidak membuat Supabase paid branch atau menambah layanan berbayar.
- Generator dan feature flag diagnosis tetap OFF sampai uji runtime di lingkungan V1.1 terisolasi lulus.
- Tidak menghapus jawaban atau riwayat siswa sebagai strategi penghematan.

## 2. Bentuk data yang disarankan

Pertahankan lima tabel V1.1 yang sudah ada pada draft, dengan tanggung jawab sempit:

| Tabel | Isi | Pola akses |
|---|---|---|
| `tka_v1_1_student_assessment_sessions` | Satu baris per upaya tes: siswa, sekolah, mapel, siklus/jadwal, status, waktu, hash token sesi | Baca/tulis satu sesi |
| `tka_v1_1_student_assessment_items` | Snapshot soal yang benar-benar diberikan, urutan, ID soal/mapping/kompetensi, kunci server | Ditulis sekali saat mulai; dibaca saat tes/submit |
| `tka_v1_1_student_responses` | Jawaban terbaru per butir, status benar hanya setelah submit | Upsert per butir yang berubah |
| `tka_v1_1_diagnostic_results` | Satu hasil final per sesi, termasuk ringkasan kompetensi | Ditulis sekali; dibaca berulang |
| `tka_v1_1_diagnostic_events` | Peristiwa siklus hidup penting untuk audit | Append-only, volume rendah |

Jangan membuat tabel terpisah untuk setiap mapel, jenjang, sekolah, atau tahun. Gunakan kolom pembeda dan indeks komposit yang sesuai. Hindari menyimpan salinan profil siswa/sekolah, nama, NISN, atau teks soal penuh di tabel hasil.

### Snapshot soal

Snapshot di `assessment_items` diperlukan agar soal yang sudah diberikan tetap dapat ditampilkan dan diaudit walaupun bank soal berubah. Namun simpan hanya field yang dibutuhkan saat ujian (teks, opsi, tipe soal, label kompetensi yang aman ditampilkan, dan metadata tampilan minimum). Jangan salin penjelasan panjang, gambar/base64, seluruh metadata bank, atau data yang dapat diambil kembali secara aman dari referensi. Kunci jawaban tetap berada di server dan tidak pernah dikirim ke browser.

Satu snapshot dibuat sekali per sesi, bukan disalin setiap autosave. Ukuran payload harus dibatasi pada saat sesi dibuat.

## 3. Penghematan operasi tulis — prioritas tertinggi

Masalah pada pola awal: setiap perubahan jawaban menunggu 650 ms, kemudian mengirim seluruh butir (hingga 60) dan melakukan upsert untuk semua butir. Ini dapat menghasilkan banyak request dan write yang tidak berubah ketika siswa mengklik cepat.

Perubahan yang disarankan:
1. UI menandai hanya `itemId` yang berubah (dirty set).
2. Autosave melakukan debounce sekitar 1,5–2 detik, bukan 650 ms. Simpan segera saat berpindah halaman/bagian dan sebelum submit; jangan mengandalkan timer sebagai satu-satunya penyimpanan.
3. Kirim hanya butir yang berubah sejak autosave terakhir. Batasi payload maksimal 60 butir dan ukuran per jawaban.
4. Setelah berhasil, bersihkan dirty marker hanya jika nilai jawaban belum berubah lagi sejak request dibuat. Gunakan antrean satu-per-sesi agar request tidak saling menimpa.
5. Jangan melakukan request jika tidak ada jawaban yang berubah.
6. Tampilkan status tersimpan/tertunda; jika gagal, pertahankan dirty marker dan coba lagi pada perubahan berikutnya atau saat koneksi pulih.
7. Submit final tetap satu transaksi server-side yang mengunci sesi dan idempotent.

Autosave tidak boleh menilai jawaban. Draft tetap menyimpan `is_correct = NULL`. Perhitungan benar/salah hanya pada submit final di database/server.

## 4. Kurangi write amplification dan audit bising

Jangan membuat satu baris `diagnostic_events` untuk setiap autosave. Autosave adalah operasi rutin dan frekuensinya tinggi; jumlah jawaban tersimpan sudah dapat dilihat dari tabel responses. Event cukup untuk:
- `session_started`
- `session_submitted`
- `session_expired`
- `result_created`
- `session_cancelled`

Jika dibutuhkan metrik autosave, gunakan agregasi operasional yang tidak menyimpan setiap perubahan jawaban, atau catat kegagalan/kejadian anomali saja. Jangan simpan jawaban siswa di event payload. Tabel event tetap append-only.

## 5. Indeks minimum dan terarah

Indeks yang sudah ada dan layak dipertahankan:
- Unique partial `(student_id, mapel) WHERE status = 'in_progress'` untuk mencegah dua sesi aktif yang sama.
- Unique `session_token_hash` untuk lookup token sesi.
- Unique `(session_id, position)` dan `(session_id, question_id)` pada item.
- Unique `(session_id, assessment_item_id)` pada response; indeks ini juga melayani lookup response per sesi.
- Unique `session_id` pada hasil.
- `(student_id, created_at DESC)` untuk hasil terbaru siswa.
- `(school_id, created_at DESC)` untuk daftar hasil terbaru sekolah bila layar sekolah memang menggunakannya.
- `(school_id, created_at DESC)` pada sesi hanya jika dashboard memang melakukan daftar sesi per sekolah.

Indeks tambahan yang disarankan setelah memeriksa query aktual:
- `(student_id, mapel, exam_token_id, created_at DESC)` dengan partial predicate `status IN ('in_progress','submitted')`, untuk menemukan sesi yang harus dilanjutkan dari token ujian yang sama.
- `(session_id, created_at DESC)` pada event hanya jika halaman audit benar-benar memfilter event per sesi.

Jangan menambah indeks untuk setiap kolom. Setiap indeks menambah ruang penyimpanan dan biaya saat INSERT/UPDATE. Jangan mengindeks JSONB payload kecuali ada query terukur yang melakukan filter pada path JSON tersebut. FK tidak otomatis berarti harus dibuatkan indeks; buat hanya jika ada pola join/delete/update yang memerlukannya.

Sebelum menetapkan indeks final, jalankan `EXPLAIN (ANALYZE, BUFFERS)` pada query representatif di database uji dengan data sintetis yang realistis. Bandingkan jumlah sequential scan, buffer read, waktu, dan ukuran indeks.

## 6. Bentuk query yang hemat

- Ambil satu sesi dengan ID dan student ID yang sudah tervalidasi; jangan memuat riwayat seluruh siswa.
- Ambil item dan jawaban tersimpan dengan dua query terbatas per sesi, bukan N+1 query per soal.
- Ambil hasil menggunakan `student_id + school_id + session_id`; jangan memuat semua hasil lalu memfilter di aplikasi.
- Gunakan kolom eksplisit pada `select`; jangan gunakan `select('*')` untuk payload besar.
- Daftar admin/guru harus selalu dibatasi sekolah/kelas, rentang tanggal, pagination, dan kolom ringkas.
- Hindari polling berkala. Realtime tidak diperlukan untuk autosave atau hasil diagnosis.
- Jangan hitung ulang hasil diagnosis pada setiap tampilan laporan. Baca `result_payload` yang disimpan saat submit.
- Hindari query agregasi lintas seluruh bank soal saat murid membuka tes; pemilihan soal dilakukan sekali ketika sesi dibuat.

## 7. Kontrol ukuran dan konkurensi

- Maksimum 60 item per sesi tetap ditegakkan di API dan database.
- Batasi ukuran jawaban dan total request di Edge Function; jangan menerima base64 atau file media pada jawaban.
- Simpan satu response row per item per sesi melalui unique constraint dan upsert.
- Kunci baris sesi (`FOR UPDATE`) hanya pada autosave/submit sesi yang sama. Jangan mengunci tabel atau banyak sesi.
- Gunakan transaksi singkat; jangan melakukan panggilan jaringan eksternal dari dalam transaksi SQL.
- Token sesi tetap berupa hash SHA-256 di database; tidak perlu menyimpan token mentah.
- RLS tetap aktif dan FORCE RLS pada tabel server-only; browser tidak mendapat akses langsung. Service role hanya dipakai di Edge Function.

## 8. Retensi dan pertumbuhan data

Jangan menghapus jawaban atau hasil secara otomatis pada tahap awal. Data diagnosis adalah riwayat belajar. Setelah ukuran dan pola penggunaan terukur, tetapkan kebijakan retensi bersama pemilik produk:
- Hasil diagnosis dan metadata sesi dipertahankan sesuai kebutuhan riwayat.
- Jawaban per butir dapat dipertahankan selama masa analisis/audit yang disetujui; jangan menghapus sebelum kebijakan disepakati.
- Event audit dapat memiliki retensi lebih pendek daripada hasil, tetapi hanya setelah kebutuhan audit ditetapkan.
- Arsip/purge harus berbasis periode, batch kecil, dapat dilanjutkan, dan diuji; jangan menjalankan DELETE massal pada jam ujian.
- Jangan memakai `TRUNCATE` atau cascade sebagai optimasi rutin.

Partisi tabel belum diperlukan pada skala awal. Pertimbangkan partisi hanya bila volume nyata sudah besar dan query/retensi terbukti membutuhkannya; partisi menambah kompleksitas FK, unique constraint, dan operasional.

## 9. Hal yang tidak perlu ditambahkan sekarang

- Tidak perlu tabel cache hasil terpisah; satu baris hasil final per sesi sudah cukup.
- Tidak perlu materialized view sebelum ada dashboard agregat yang terbukti berat.
- Tidak perlu Redis, queue, cron, vector database, atau Supabase Realtime untuk autosave.
- Tidak perlu menyimpan seluruh payload jawaban pada event log.
- Tidak perlu duplikasi tabel untuk sekolah premium. Premium adalah entitlement/aturan akses, bukan alasan menggandakan skema ujian.
- Tidak perlu menyimpan statistik agregat per siswa setiap kali jawaban disimpan.

## 10. Tahapan penerapan yang aman

1. Terapkan perubahan UI autosave dirty-only dan debounce lebih longgar di branch V1.1.
2. Perbarui draft SQL agar event autosave tidak ditulis dan indeks resume ditambahkan hanya setelah query plan mengonfirmasi manfaatnya.
3. Jalankan tes unit, SQL disposable, serta simulasi beban dengan jumlah siswa serentak yang disepakati.
4. Ukur request per siswa, row writes per sesi, ukuran payload, p95 latency, CPU, I/O, dan koneksi.
5. Review indeks menggunakan query plan dan advisor; hapus indeks yang tidak digunakan setelah observasi.
6. Baru setelah lingkungan V1.1 terisolasi tersedia dan semua uji lulus, siapkan migration final untuk direview. Jangan apply ke project aktif/production sebagai bagian dari pekerjaan ini.

## 11. Kriteria penerimaan

- Perubahan satu jawaban tidak meng-upsert 60 baris.
- Autosave tidak membuat event audit per request.
- Resume hanya membaca sesi milik siswa dan token ujian yang sama.
- Tidak ada query N+1 untuk item atau response.
- Submit tetap atomik, idempotent, dan menilai jawaban di server.
- Tidak ada akses tabel langsung dari browser.
- Tidak ada penghapusan jawaban/hasil.
- Uji beban menunjukkan jumlah operasi tulis per perubahan sebanding dengan jumlah butir yang berubah, bukan jumlah seluruh butir dalam sesi.
- V1 dan production tidak berubah; V1.1 tetap OFF sampai runtime E2E terisolasi lulus.


## 12. Implementasi pada branch V1.1 — 6 Desember 2026

Perubahan awal yang mengikuti rancangan ini sudah dibuat pada branch `feat/pandu-tka-v1-1`:

- `V11StudentDiagnosticPortal.tsx` menggunakan dirty set per `itemId`; autosave hanya mengirim jawaban yang berubah, bukan seluruh butir.
- Debounce autosave diubah dari 650 ms menjadi 1.800 ms untuk menggabungkan perubahan cepat.
- Autosave diserialkan melalui satu antrean per komponen agar request tidak saling mendahului. Dirty marker hanya dibersihkan jika nilai jawaban saat ini sama dengan nilai yang berhasil dikirim; perubahan baru selama request berlangsung tetap menunggu penyimpanan berikutnya.
- Pemulihan jawaban dari server tidak ditandai sebagai perubahan baru.
- Fungsi SQL draft tidak lagi menulis event `response_saved` setiap autosave. Event audit tetap untuk transisi penting seperti submit, kedaluwarsa, hasil dibuat, dan pembatalan.
- Check constraint jenis event diselaraskan dengan penghapusan `response_saved`.
- Indeks sesi sekolah yang belum terbukti dibutuhkan untuk query operasional diganti dengan indeks komposit untuk query resume yang benar-benar digunakan Edge Function: `student_id + mapel + exam_token_id + created_at DESC`, hanya untuk baris dengan `exam_token_id` terisi.
- Tes SQL ditambah assertion bahwa autosave rutin tidak membuat event audit.

Commit implementasi:
- `4efcb2d4eb9d152333a3afbf55295ed1cef4b433` — autosave dirty-only
- `200b3bd997de696296b336c99bf0d2dba7e99afc` — optimasi draft SQL dan indeks resume
- `93c6ebc63bc369c419a0f65c8ffe3700a9dd23cf` — tes tanpa audit event autosave

Validasi CI untuk commit terakhir berjalan sebagai run `47611268515`; status saat catatan ini ditulis masih berjalan. Hasil tidak boleh dinyatakan lulus sebelum workflow selesai.

Belum ada migration yang diterapkan ke Supabase. Perubahan SQL masih berupa draft dokumentasi; project aktif/production tidak disentuh. Belum ada uji beban runtime pada database V1.1 terisolasi. Debounce 1.800 ms merupakan nilai awal yang harus dievaluasi dengan pengukuran kehilangan draft, jumlah request, dan p95 latency pada uji beban.
