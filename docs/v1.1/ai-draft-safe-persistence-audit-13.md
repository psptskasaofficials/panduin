# PANDU TKA V1.1 — audit persistensi draf AI (13)

Tanggal pemeriksaan: 2026-12-06

## Temuan kritis

Aksi `draft_v1_1` pada branch saat ini hanya mengembalikan draf tervalidasi dan provenance di respons API. Aksi itu belum menyimpan draf ke database.

Jangan menyimpan hasil `draft_v1_1` dengan aksi generik `save` sebelum jalur penyimpanan khusus tersedia.

Alasannya: RPC lama `curator_submit_draft` menghitung status kurasi dan menetapkan `is_in_practice_bank = true` ketika skor total minimal 16, skor dimensi terendah minimal 3, teks soal tersedia, dan jumlah opsi memenuhi batas. Dengan demikian, soal dapat otomatis masuk ke Bank Soal Latihan Mandiri setelah aksi `save`. Ini bukan jalur review-only yang aman untuk kandidat AI yang baru dibuat.

## Bukti dari implementasi database

RPC lama:
- Memvalidasi sesi kurator melalui wrapper `curator_submit_draft(p_session_token, ...)`.
- Menyimpan ke `curator_question_drafts`.
- Menetapkan `curation_status = 'LAYAK'` dan `is_in_practice_bank = true` jika ambang skor tercapai.
- Mengembalikan pesan bahwa draf otomatis masuk Bank Soal Latihan Mandiri.

Karena itu, pernyataan bahwa aksi `draft_v1_1` tidak mempromosikan soal hanya berlaku untuk aksi generate yang saat ini belum menyimpan apa pun. Pernyataan tersebut tidak boleh diperluas ke aksi `save` yang sudah ada.

## Keputusan keamanan

1. Jangan memanggil aksi generik `save` untuk menyimpan draf hasil `draft_v1_1`.
2. Jangan mengubah perilaku RPC lama untuk seluruh pengguna kurator; hal itu berisiko mengubah alur V1 yang sudah berjalan.
3. Siapkan jalur V1.1 terpisah untuk persistensi kandidat AI, dengan:
   - penyimpanan terisolasi dari bank latihan dan bank ujian;
   - status awal wajib `generated_unreviewed`;
   - provenance terstruktur: versi kerangka, node kompetensi, level kognitif resmi (bila ada), jenjang, mapel, target mastery internal, dan jenis soal;
   - akses hanya melalui Edge Function setelah validasi sesi kurator;
   - tidak ada flag otomatis ke bank latihan, bank ujian, atau pemetaan approved;
   - perubahan status hanya melalui review manusia yang mencatat identitas reviewer dan catatan review.
4. Evaluasi AI tetap menjadi masukan reviewer, bukan persetujuan otomatis.
5. Uji jalur baru secara terpisah sebelum Edge Function di-deploy. Tidak boleh ada pemanggilan Gemini sampai biaya/kuota tanpa biaya dipastikan.

## Status saat audit

- Tidak ada data draf baru yang disimpan.
- Tidak ada perubahan pada `curator_question_drafts`, bank latihan, `question_bank`, kunci, pembahasan, atau hasil ujian.
- Tidak ada perubahan pada RPC lama.
- Edge Function produksi belum diubah.
- PR #11 tetap draft.

