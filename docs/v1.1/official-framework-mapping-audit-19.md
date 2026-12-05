# PANDU TKA V1.1 — Audit Kerangka Resmi dan Pemetaan Kompetensi #19

Tanggal audit: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Status: **read-only audit; temuan belum menjadi perubahan data**  
Dampak: dokumentasi pada branch pengembangan saja. Tidak ada perubahan database, bank soal, V1, migration, Edge Function, atau deployment.

## 1. Batasan dan prinsip audit

Audit dilakukan dengan membaca:
- registry kerangka, node kompetensi, dan pemetaan pada Supabase;
- metadata bank soal secara agregat;
- dokumen audit/crosswalk yang telah ada pada branch;
- halaman dan regulasi resmi Pusmendik yang tersedia pada portal resmi.

Tidak dilakukan INSERT, UPDATE, DELETE, DDL, perubahan policy/grant, merge, atau deployment. Isi soal, kunci, dan pembahasan tidak diubah.

## 2. Sumber resmi yang berlaku sebagai rujukan

Sumber primer yang diperiksa:
1. Portal TKA Pusmendik: https://pusmendik.kemendikdasmen.go.id/tka/
2. Kerangka SD: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sd/
3. Kerangka SMP: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/smp/
4. Kerangka SMA/MA/SMK/MAK: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sma/
5. Unduhan resmi: https://pusmendik.kemendikdasmen.go.id/tka/unduhan/
6. Peraturan Kepala BKPDM Nomor 1 Tahun 2026 tentang Kerangka Asesmen TKA pada SMK/MAK: https://pusmendik.kemendikdasmen.go.id/uploads/wbbm/7253_Salinan%20Peraturan%20Kepala%20BKPDM%20Nomor%201%20Tahun%202026%20TKA.pdf
7. Kepmendikdasmen Nomor 56 Tahun 2026 tentang Pedoman Penyelenggaraan TKA dan AN: tersedia pada portal resmi Pusmendik.

Portal resmi menyebut mata uji wajib SD/SMP adalah Bahasa Indonesia dan Matematika. Untuk SMA/MA/SMK/MAK, mata uji wajib adalah Bahasa Indonesia, Matematika, dan Bahasa Inggris, disertai mata pelajaran pilihan. Pada 2026 juga telah terbit kerangka khusus mata uji Program Keahlian untuk SMK/MAK. Karena itu, kerangka umum mata pelajaran wajib tidak boleh dianggap sudah mencakup kerangka khusus Program Keahlian SMK.

## 3. Snapshot database saat audit

| Komponen | Jumlah / status |
|---|---:|
| Versi kerangka | 6, seluruhnya `draft` |
| Node kompetensi | 79 |
| Node dengan `source_page` terisi | 0 |
| Versi kerangka dengan `source_document_date` terisi | 0 |
| Pemetaan | 394 |
| Soal unik yang memiliki pemetaan | 349 |
| Pemetaan `approved` | 0 |
| Versi kerangka `verified` | 0 |
| Bank soal | 390 baris; 385 aktif, 5 nonaktif |

### 3.1 Cakupan registry kerangka

Enam versi yang tersimpan:
- SD — Bahasa Indonesia
- SD — Matematika
- SMP — Bahasa Indonesia
- SMP — Matematika
- SMA — Bahasa Inggris
- SMK — Bahasa Inggris

**Kesenjangan kritis:** registry belum memiliki versi kerangka SMA Bahasa Indonesia dan SMA Matematika, meskipun keduanya mata uji wajib. Registry juga belum memuat kerangka khusus Program Keahlian SMK/MAK berdasarkan Peraturan Kepala BKPDM Nomor 1 Tahun 2026.

Kerangka Bahasa Inggris SMA dan SMK disimpan terpisah, tetapi pemisahan registry saja belum membuktikan bahwa setiap soal dari bank gabungan SMA/SMK sesuai untuk kedua jenjang.

### 3.2 Keterlacakan sumber belum memadai

Seluruh 79 node memiliki `source_page = NULL`; seluruh 6 versi memiliki `source_document_date = NULL`. Akibatnya, redaksi node belum memiliki rujukan halaman/bagian sumber yang dapat diverifikasi langsung dari data. URL sumber pada level versi saja tidak cukup untuk mengaudit asal setiap elemen, subelemen, kompetensi, atau subkompetensi.

Sebelum status kerangka dapat dinaikkan menjadi `verified`, setiap node perlu memiliki rujukan sumber yang tepat (halaman/bagian/matriks), versi dokumen dan tanggal yang benar, serta pemeriksaan redaksi terhadap sumber primer.

## 4. Temuan khusus Bahasa Inggris SMA/SMK

Perbandingan node yang tersimpan dengan matriks resmi Bahasa Inggris wajib SMA menunjukkan perbedaan substansial yang perlu ditangani sebelum pemetaan digunakan.

Contoh:
- Node `ENG_TXT_01` saat ini berbunyi tentang mengidentifikasi kata serapan dari bahasa daerah/asing. Redaksi tersebut tidak cocok dengan subkompetensi utama Bahasa Inggris wajib yang dipublikasikan pada matriks portal; matriks Bahasa Inggris mencantumkan menemukan/mengidentifikasi informasi, mengklasifikasi, membuat kerangka, meringkas, dan mensintesis.
- Kelompok inferensial yang tersimpan lebih menekankan simpulan ide pokok/tokoh, hubungan antarkalimat, dan prediksi kelanjutan. Matriks Bahasa Inggris wajib juga mencakup simpulan detail pendukung, topik/target pembaca/tujuan, hubungan antar-ide, sebab-akibat, sudut pandang penulis, serta implikasi/konsekuensi.
- Kelompok evaluasi yang tersimpan tidak menunjukkan seluruh rumusan spesifik matriks Bahasa Inggris, termasuk penilaian realitas/fantasi, fakta/opini, kecukupan/validitas informasi, kesesuaian bagian teks, dan tanggapan isi teks.

Sumber pembanding: halaman resmi Bahasa Inggris wajib SMA  
https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sma/?jenis=mata-pelajaran-wajib&mapel=bahasa-inggris

Temuan ini bukan sekadar masalah label. Ini berarti kamus Bahasa Inggris yang tersimpan belum terbukti sebagai transkripsi lengkap dan tepat dari matriks Bahasa Inggris wajib. Node yang tidak sesuai atau tidak lengkap harus dikarantina dari pemetaan diagnostik sampai kamus direvisi dan diverifikasi. Jangan mengubah node atau mapping produksi berdasarkan audit ini saja.

## 5. Temuan pemetaan

| Kelompok | Record | Soal unik | Status |
|---|---:|---:|---|
| SD Bahasa Indonesia | 91 | 91 | seluruhnya proposed |
| SD Matematika | 90 | 90 | seluruhnya proposed |
| SMP Bahasa Indonesia | 67 | 67 | seluruhnya proposed |
| SMP Matematika | 56 | 56 | seluruhnya proposed |
| SMA Bahasa Inggris | 45 | 45 | seluruhnya proposed |
| SMK Bahasa Inggris | 45 | 45 | seluruhnya proposed |
| **Total** | **394** | **349** | **0 approved** |

Catatan:
- 45 soal unik Bahasa Inggris dengan label bank `SMA/SMK` masing-masing memiliki dua record pemetaan: satu ke registry SMA dan satu ke registry SMK. Ini menghasilkan 90 record untuk 45 soal. Karena asal jenjang/konteks setiap butir belum dibuktikan, jangan menafsirkan pemetaan ganda sebagai bukti otomatis bahwa seluruh soal sesuai untuk kedua jenjang.
- Dua soal Bahasa Indonesia berlabel `SEMUA` memiliki usulan pemetaan ke SD. Usulan itu tetap harus ditinjau per butir dan tidak mengubah cakupan jenjang pada bank lama.
- Seluruh record masih `proposed`. Belum ada persetujuan kurator, sehingga belum boleh dipakai sebagai dasar diagnosis kompetensi final.

## 6. Struktur dan mutu pemetaan yang perlu ditingkatkan

1. Pemetaan Matematika SD/SMP pada sebagian besar butir berhenti di node elemen/subelemen, bukan kompetensi dan indikator terukur. Ini dapat berguna untuk pengelompokan materi, tetapi belum cukup untuk menyimpulkan kemampuan spesifik murid.
2. Pemetaan Bahasa Indonesia SD/SMP menggunakan subkompetensi yang lebih terperinci, tetapi tetap perlu pemeriksaan isi stimulus, tuntutan pertanyaan, opsi, kunci, dan pembahasan per butir.
3. Tiga kandidat Bahasa Inggris per jenjang masih dipetakan pada node kompetensi tingkat atas dalam dokumentasi sebelumnya; status tersebut harus dipertahankan sebagai perlu review, bukan dipaksa ke subkompetensi terdekat.
4. Empat soal SMP Matematika yang sebelumnya ditahan untuk pemeriksaan visual tetap harus ditahan sampai stimulus visual benar-benar dapat dibaca dan mendukung jawaban.
5. Label `SEMUA` tidak membuktikan kesesuaian semua jenjang. Sebanyak 35 soal Matematika `SEMUA` tetap belum memiliki usulan pemetaan final.
6. Level penguasaan internal PANDU TKA (`intervensi`, `level_0`, `level_1_2`, `cakap`, `mahir`) harus tetap dipisahkan dari level/proses kognitif resmi TKA.

## 7. Audit keamanan RLS — klarifikasi hasil pemeriksaan

Supabase memberi advisory bahwa 17 tabel publik belum mengaktifkan RLS:
`staff_accounts`, `mapping_cycles`, `school_exam_schedules`, `exam_tokens`, `exam_token_usages`, `student_drill_logs`, `diagnostic_sessions`, `hero_announcements`, `supervisor_reports`, `curator_question_drafts`, `independent_practice_schedules`, `independent_practice_attempts`, `staff_monitoring_sessions`, `student_exam_presence`, `student_exam_monitoring_sessions`, `curator_auth_sessions`, dan `curator_auth_attempts`.

Pemeriksaan katalog PostgreSQL secara baca-saja menunjukkan:
- RLS memang tidak aktif dan tidak ada policy pada 17 tabel tersebut.
- Pemeriksaan hak tabel untuk role `anon` dan `authenticated` tidak menemukan hak langsung SELECT, INSERT, atau UPDATE pada tabel-tabel itu.

Karena itu, advisory umum yang menyebut seluruh tabel otomatis terbuka untuk anon/authenticated tidak didukung oleh pemeriksaan privilege saat ini. **Belum ada bukti dari audit ini bahwa 17 tabel dapat dibaca publik melalui hak tabel langsung.** Namun, RLS tetap merupakan pertahanan berlapis yang belum diterapkan. Jangan mengaktifkannya massal tanpa desain policy berdasarkan pola akses yang benar, karena dapat memutus jalur aplikasi lama. Perlu audit grant lengkap (termasuk DELETE), view, function SECURITY DEFINER, dan jalur Edge Function sebelum perubahan keamanan apa pun.

Empat tabel fondasi V1.1 `tka_*` yang diperiksa telah mengaktifkan RLS dan tidak memberikan akses klien anon/authenticated.

## 8. Dampak terhadap diagnosis dan rekomendasi belajar

Untuk menjaga keakuratan laporan murid:
- Jangan gunakan framework berstatus draft atau mapping proposed sebagai fakta kompetensi terverifikasi.
- Jangan menyimpulkan penguasaan dari label elemen atau satu butir.
- Minimal dua bukti saja merupakan pagar awal; kualitas, independensi stimulus, variasi konteks, kesesuaian jenjang, dan konsistensi kunci juga harus diperiksa.
- Jika indikator belum terverifikasi atau bukti tidak cukup, tampilkan `bukti belum cukup`.
- Rekomendasi belajar harus mengacu pada kompetensi yang telah tervalidasi, bukan pada label legacy yang sekadar mirip.

## 9. Prioritas tindak lanjut

| Prioritas | Pekerjaan | Gerbang selesai |
|---|---|---|
| P0 | Perbaiki dan cocokkan kamus Bahasa Inggris dengan matriks resmi Bahasa Inggris wajib; catat sumber per node | Redaksi lengkap, rujukan sumber, review manual |
| P0 | Tambahkan kamus kerangka SMA Bahasa Indonesia dan Matematika berdasarkan sumber primer | Elemen, subelemen, kompetensi, subkompetensi, proses kognitif dan contoh resmi tervalidasi |
| P0 | Pisahkan cakupan umum SMA/SMK dari kerangka Program Keahlian SMK/MAK 2026 | Sumber regulasi 2026 dan struktur program keahlian tercatat |
| P1 | Lengkapi metadata provenance seluruh 6 versi dan 79 node | Tanggal dokumen, nomor regulasi, URL, halaman/matriks |
| P1 | Tinjau ulang 45 soal Bahasa Inggris gabungan SMA/SMK per butir | Bukti kecocokan jenjang, konteks, tingkat A2/B1, jenis teks, dan kompetensi |
| P1 | Review 4 soal SMP Matematika yang ditahan serta 35 soal Matematika SEMUA | Stimulus dan cakupan jenjang diverifikasi |
| P1 | Audit RLS/grant/view/function dan akses Edge Function | Model akses tervalidasi tanpa merusak alur V1 |
| P2 | Lanjutkan audit kunci, pembahasan, indikator, stimulus, dan representasi level bank soal | Review substansi per butir dan uji paket terisolasi |

## 10. Keputusan keselamatan

- Semua 6 versi kerangka tetap `draft`.
- Semua 394 pemetaan tetap `proposed`.
- Tidak ada promosi ke `approved`.
- Generator tetap nonaktif sampai sumber dan kerangka yang dipakai berstatus verified.
- Tidak ada perubahan database produksi, bank soal, V1, hasil ujian, log drill, RPC V1, atau deployment.
- PR #11 tetap draft dan tidak digabung.

Audit ini merupakan hasil pemeriksaan struktur dan kesesuaian sumber awal. Audit substansi lengkap per butir dan persetujuan kurator masih diperlukan sebelum V1.1 dapat digunakan untuk diagnosis atau rekomendasi kompetensi.
