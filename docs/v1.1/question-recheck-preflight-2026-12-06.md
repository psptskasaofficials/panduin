# PANDU TKA V1.1 — Recheck Pra-kelulusan Butir Revisi

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: pemeriksaan struktural ulang atas 44 butir berstatus `revised_pending_recheck` pada bank soal SD/SMP Bahasa Indonesia dan Matematika.

## Hasil pemeriksaan

Pemeriksaan read-only terhadap field soal, opsi, kunci, hint, pembahasan, dan pasangan field duplikat menemukan:

- 44/44 butir memiliki teks soal, opsi, kunci, hint, dan pembahasan terisi.
- 0 butir dengan opsi atau kunci utama kosong.
- 0 butir dengan hint atau pembahasan kosong.
- 9 butir memiliki perbedaan antara `options_json` dan salinan `opsi_kunci_json.opsi`.
- 1 butir memiliki perbedaan antara `correct_answer` dan salinan `opsi_kunci_json.kunci`; butir ini juga termasuk kelompok perbedaan opsi.
- 2 butir memiliki perbedaan antara `question_text` dan field duplikat `pertanyaan`.
- Dengan memperhitungkan irisan tersebut, 11 butir perlu rekonsiliasi field sebelum status recheck dapat diputuskan.

## Keputusan audit

1. Tidak ada status gate yang dinaikkan menjadi `content_pass` pada pemeriksaan ini.
2. Semua 44 butir tetap `revised_pending_recheck` sampai sumber field yang benar-benar dipakai oleh alur aplikasi dipastikan dan perbedaan duplikat direkonsiliasi.
3. Perbedaan ini tidak otomatis berarti kunci utama salah. Pemeriksaan harus memastikan field mana yang dibaca oleh aplikasi dan memastikan representasi duplikat tidak menyesatkan proses kurasi berikutnya.
4. Tidak ada perubahan pada konten soal, opsi, kunci, status aktif, mapping, atau riwayat jawaban siswa.
5. Butir yang sudah ditahan untuk bukti visual/sumber/keselamatan tetap berada pada status hold dan tidak disentuh oleh recheck ini.

## Tindak lanjut

- Telusuri pemakaian field soal pada alur baca/tampil/penilaian aplikasi.
- Cocokkan tiap butir terdampak dengan laporan audit batch dan sumber stimulus.
- Rekonsiliasi hanya field yang terbukti menjadi sumber data runtime dan field duplikatnya, dengan pembacaan ulang setelah perubahan.
- Ulangi pemeriksaan konten sebelum mengubah status gate.
- Generator tetap disabled; mapping tetap memerlukan review dan approval terpisah.

## CI

GitHub Actions run `47587900162` pada head `10f8759ea419b2d5166fd5145ae73514d5604c31` selesai dengan conclusion `success`. Tahap build, lint, type-check Edge Function, uji scope/generator, diagnosis, serta pengujian migrasi PostgreSQL seluruhnya sukses.

Tidak ada merge atau deployment production.
