# PANDU TKA V1.1 — Recheck Pra-kelulusan Butir Revisi

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: pemeriksaan struktural ulang atas 44 butir berstatus `revised_pending_recheck` pada bank soal SD/SMP Bahasa Indonesia dan Matematika.

## Hasil pemeriksaan struktural

Pemeriksaan read-only terhadap field soal, opsi, kunci, hint, pembahasan, dan pasangan field duplikat menemukan:

- 44/44 butir memiliki teks soal, opsi, kunci, hint, dan pembahasan terisi.
- 0 butir dengan opsi atau kunci utama kosong.
- 0 butir dengan hint atau pembahasan kosong.
- 9 butir memiliki perbedaan antara `options_json` dan salinan `opsi_kunci_json.opsi`.
- 1 butir memiliki perbedaan antara `correct_answer` dan salinan `opsi_kunci_json.kunci`; butir ini juga termasuk kelompok perbedaan opsi.
- 2 butir memiliki perbedaan antara `question_text` dan field duplikat `pertanyaan`.
- Dengan memperhitungkan irisan tersebut, 11 butir memiliki perbedaan salinan yang perlu diperiksa; perbedaan itu bukan bukti bahwa field utama runtime salah.

## Penelusuran sumber field runtime

Penelusuran kode aplikasi dan definisi RPC database pada 6 Desember 2026 mengonfirmasi:

1. `src/lib/questionPackage.ts` menormalisasi soal dari `question_text`, `options_json`, dan `correct_answer`.
2. `src/components/StudentExamPortal.tsx` memuat paket melalui RPC secure `student_get_official_exam_questions` dan meneruskan hasilnya ke normalizer tersebut.
3. Implementasi secure getter memanggil getter legacy yang mengambil baris bank soal, lalu secara eksplisit menghapus `correct_answer` dan `opsi_kunci_json` dari payload yang dikirim ke browser. Ini melindungi kunci agar tidak terekspos sebelum ujian selesai.
4. RPC secure penyelesaian ujian mengambil ulang `correct_answer` langsung dari `question_bank` di server dan memvalidasi jawaban di sisi database.
5. `src/components/QuestionBankManager.tsx` menggunakan `question_text`, `options_json`, dan `correct_answer` untuk alur edit/preview bank soal. Sebagian preview memiliki fallback `question_text || pertanyaan`, tetapi fallback tampilan itu tidak membuktikan bahwa field duplikat adalah sumber utama.

**Kesimpulan sumber data:** untuk alur ujian dan pengelolaan bank soal yang ditelusuri, field utama yang dipakai adalah `question_text`, `options_json`, dan `correct_answer`. `pertanyaan` serta `opsi_kunci_json` tidak terbukti menjadi sumber kebenaran pada alur runtime tersebut. Kunci tetap berada di server saat paket ujian dikirim ke browser dan diverifikasi ulang oleh RPC secure saat submit.

## Keputusan audit

1. Setelah koreksi dan pembacaan ulang per butir terhadap laporan audit, stimulus, opsi, kunci, hint, dan pembahasan, seluruh 44 butir selesai direcheck dan dipindahkan dari `revised_pending_recheck` ke `content_pass`.
2. Dua butir Matematika SD yang sebelumnya masih menunggu kejelasan redaksi telah diperbaiki: redaksi trapesium sama kaki diperjelas agar kunci unik; redaksi kapasitas parkir menyebut panjang lajur dan kebutuhan panjang per mobil secara eksplisit.
3. Sebelas baris yang memiliki perbedaan salinan telah diselaraskan pada field duplikat saja (`pertanyaan`, `opsi_kunci_json.opsi`, `opsi_kunci_json.kunci`) mengikuti field utama runtime. Tidak ada field utama yang ditimpa. Pemeriksaan ulang menghasilkan 0 perbedaan tersisa.
4. Koreksi konten terbatas pada dua butir Matematika SD tersebut. Rekonsiliasi 11 salinan tidak mengubah sumber runtime. Tidak ada soal dihapus/dinonaktifkan dan tidak ada riwayat jawaban siswa diubah.
5. Butir yang sudah ditahan untuk bukti visual/sumber/keselamatan tetap berada pada status hold dan tidak disentuh.

## Tindak lanjut

- Hasil recheck: 198 `content_pass`, 106 held, 0 `revised_pending_recheck`, dan 0 `pending_review` dari 304 soal aktif SD/SMP.
- Pemeriksaan release predicate tetap menghasilkan 0 soal releasable karena belum ada mapping utama yang `approved`; `content_pass` bukan persetujuan mapping dan bukan izin rilis.
- Generator tetap disabled; mapping tetap memerlukan review dan approval terpisah.

## CI dan batas perubahan

GitHub Actions run `47588034282` (run #386) pada head `ac0c6f4a613e9cd0b6e22b3f24b79493c67018fc` selesai dengan conclusion `success`. Build produksi, lint, type-check Edge Function, uji scope/generator, diagnosis, dan seluruh uji migrasi PostgreSQL yang tercantum di workflow berhasil.

Release gate mencatat 652 event append-only setelah 44 keputusan recheck. Generator tetap disabled. Tidak ada merge atau deployment production dan tidak ada perubahan pada V1 RPC.
