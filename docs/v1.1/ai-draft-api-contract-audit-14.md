# PANDU TKA V1.1 — audit kontrak API dan batas persistensi (14)

Tanggal pemeriksaan: 2026-12-06

## Ringkasan pemeriksaan

Audit lanjutan dilakukan pada source branch `feat/pandu-tka-v1-1` dan skema Supabase produksi `ylwvjdvteqsdudrhuosd`. Pemeriksaan bersifat baca-saja; tidak ada perubahan database atau deployment.

## Temuan terverifikasi

### 1. Autentikasi kurator dapat dipakai sebagai gerbang

Source Edge Function memvalidasi `sessionToken` melalui RPC `curator_get_workspace(p_session_token)`. Wrapper database mencocokkan SHA-256 token dengan `curator_auth_sessions`, memeriksa `revoked_at IS NULL`, `expires_at > now()`, serta status akses sekolah.

Respons workspace menyediakan identitas sekolah termasuk `school.id`, `school.npsn`, dan `school.jenjang`. Jalur V1.1 harus mengambil identitas sekolah dari hasil validasi server ini, bukan menerima `school_id`, NPSN, atau identitas reviewer dari payload klien.

### 2. Ada bug urutan pemeriksaan konfigurasi untuk aksi non-AI

Saat ini source mengambil `GEMINI_API_KEYS` dan mengembalikan HTTP 503 bila kosong sebelum membedakan aksi `draft_v1_1`, `draft`, `evaluate`, atau `save`.

Konsekuensinya, aksi penyimpanan draf V1.1 yang seharusnya hanya melakukan validasi dan operasi database tidak boleh diletakkan di bawah pemeriksaan wajib Gemini. Pada implementasi berikutnya, pemeriksaan kunci harus dibatasi hanya pada aksi yang benar-benar memanggil model. Penyimpanan dan review tidak boleh menimbulkan biaya AI.

### 3. Kondisi kerangka resmi saat pemeriksaan

Terdapat enam versi kerangka: SD Bahasa Indonesia, SD Matematika, SMP Bahasa Indonesia, SMP Matematika, SMA Bahasa Inggris, dan SMK Bahasa Inggris. Seluruhnya masih berstatus `draft`; tidak ada yang `verified`.

Karena `draft_v1_1` mensyaratkan status `verified`, generator V1.1 saat ini memang akan menolak semua permintaan generate. Jangan mengubah status kerangka menjadi `verified` hanya untuk membuka generator. Verifikasi harus dilakukan setelah pencocokan dokumen resmi, jenjang, mapel, struktur node, dan bukti sumber selesai.

### 4. Tabel lama tidak aman untuk dipakai sebagai tempat draf AI V1.1

`curator_question_drafts` memiliki kolom `is_in_practice_bank`, `promoted_question_id`, dan `curation_status`. Tabel ini dipakai workspace kurator lama dan terkait dengan RPC `curator_submit_draft`. Jangan gunakan tabel/RPC tersebut untuk persistensi kandidat AI V1.1.

### 5. Batas akses tabel fondasi V1.1

Tabel `tka_framework_versions`, `tka_competency_nodes`, dan `tka_mapping_review_events` telah mengaktifkan RLS. Hak akses tabel yang terlihat untuk tabel-tabel tersebut hanya `postgres` dan `service_role`; tidak ditemukan grant tabel untuk `anon` atau `authenticated`.

Tabel lama `curator_question_drafts` dan `curator_auth_sessions` tidak mengaktifkan RLS. Jangan memperluas akses langsung ke tabel-tabel lama atau mengubah RLS legacy sebagai bagian dari fitur ini.

## Kontrak desain persistensi V1.1

Sebelum menulis migration atau mengubah Edge Function, implementasi harus memenuhi semua ketentuan berikut:

1. Buat tabel khusus, misalnya `tka_ai_question_drafts`, terpisah dari `curator_question_drafts` dan `question_bank`.
2. Simpan provenance eksplisit: framework version, competency node, optional official cognitive-level node, jenjang, mapel, target mastery internal, question type, question payload, dan metadata generator.
3. Ambil `school_id` dan NPSN hanya dari workspace yang telah divalidasi. Simpan actor/session reference yang aman untuk audit; jangan simpan token mentah.
4. Status awal ditetapkan server/database menjadi `generated_unreviewed`. Payload klien tidak boleh menentukan status.
5. Tabel draf tidak memiliki kolom atau jalur promosi otomatis ke bank latihan/ujian. Tidak memanggil `curator_submit_draft` atau RPC lama.
6. Buat tabel event append-only untuk riwayat review. Setiap keputusan manusia wajib mencatat reviewer yang tervalidasi, status sebelumnya/baru, catatan review, dan waktu.
7. Review AI atau skor AI tidak dapat mengubah status menjadi approved. Keputusan hanya berasal dari aksi review manusia yang terautentikasi.
8. RLS aktif; tidak ada policy atau grant untuk `anon`/ `authenticated`. Operasi hanya melalui Edge Function dengan service role setelah validasi sesi.
9. Validasi server memastikan framework berstatus `verified`, kompetensi termasuk dalam framework yang sama, cognitive-level node (bila ada) termasuk framework yang sama, serta jenjang/mapel sesuai sekolah.
10. Uji bahwa draft tidak dapat dibaca dari API publik, tidak masuk workspace/bank V1, tidak mengubah data soal/ujian, dan tidak dapat dipromosikan tanpa review.

## Urutan implementasi aman

1. Finalisasi skema dan constraint melalui migration aditif yang ditinjau.
2. Uji migration di lingkungan non-produksi atau salinan skema sebelum diterapkan ke proyek utama.
3. Tambahkan aksi API terpisah `save_draft_v1_1` dan `review_draft_v1_1`; pisahkan pemeriksaan Gemini dari aksi database.
4. Tambahkan pengujian kontrak untuk sesi tidak valid/kedaluwarsa, sekolah tidak cocok, framework belum verified, kompetensi lintas-framework, payload tidak valid, status awal paksa, dan event review append-only.
5. Hubungkan UI kurator hanya setelah kontrak API stabil.
6. Deploy hanya setelah uji kompatibilitas V1 dan uji keamanan lulus.

## Status dan batas perubahan

- Pemeriksaan Supabase dilakukan read-only.
- Tidak ada migration atau perubahan tabel diterapkan.
- Tidak ada draf AI yang dibuat atau disimpan.
- Tidak ada panggilan Gemini.
- Tidak ada perubahan pada RPC lama, tabel bank soal, kunci, pembahasan, sesi ujian, atau log latihan.
- Edge Function produksi tidak diubah.
- PR #11 tetap draft dan belum digabung.
