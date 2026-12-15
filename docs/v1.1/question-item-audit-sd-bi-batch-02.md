# PANDU TKA V1.1 — Audit Butir SD Bahasa Indonesia Batch 02

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: 12 butir aktif berikutnya pada SD Bahasa Indonesia, setelah batch 01.  
Acuan kompetensi: Perkaban Kepala BSKAP Nomor 047/H/AN/2025, halaman 9–10, dan matriks resmi Pusmendik SD Bahasa Indonesia.

## Batas audit

- Penilaian dilakukan pada tuntutan kognitif pertanyaan, bukti dalam stimulus, opsi/kunci, kesesuaian bentuk soal, serta kandidat subkompetensi.
- Status mapping yang ada tetap `proposed`; audit dokumen tidak menyetujui mapping di database.
- Tidak ada perubahan terhadap bank soal, kunci, histori pengerjaan, atau data murid.
- Butir visual ditahan sampai seluruh aset benar-benar diperiksa.
- Kategori teks pada kolom legacy bukan pengganti elemen/subkompetensi resmi.

## Hasil per butir

| Question ID | Kandidat resmi | Hasil | Temuan dan tindak lanjut |
|---|---|---|---|
| `2acaa543-e294-4e4f-84ad-4ff526d8797a` | `BI_INF_01` — menyimpulkan ide pokok, gagasan pendukung, amanat, peristiwa, dan/atau nilai | `revise` | Stimulus adalah teks informasi/eksplanasi tentang tanah longsor, bukan cerita fiksi. Frasa “amanat cerita” tidak tepat untuk genre ini. Ubah redaksi menjadi kesimpulan/pesan yang dapat ditarik dari informasi, lalu pastikan tiap pernyataan benar-benar didukung isi bacaan. Jangan ubah genre menjadi fiksi. |
| `2ada27c9-2a12-4518-963e-c2c98ae2bb6f` | Kandidat `BI_TXT_01` — kosakata umum dan khusus | `revise` | Kata “kikir” ditafsirkan dari konteks. Mapping saat ini ke `BI_INF_03` kurang presisi karena node resmi tersebut secara khusus menyebut makna ungkapan, sedangkan yang diuji adalah makna kosakata. Alihkan kandidat mapping ke `BI_TXT_01` dalam status `proposed`; jangan menyebut “kikir” sebagai ungkapan. |
| `2b2f66f7-1720-4fb2-ab18-8e5d9fd7a9ff` | `BI_EVA_02` — menilai kesesuaian antarunsur/antarinformasi | `pass` | Murid membandingkan pendapat pembaca dengan kejadian pada akhir cerita. Kunci sesuai bukti: Yunus menemani Kamal sampai mandiri dan menegurnya secara tegas. Tuntutan evaluasi pendapat relevan dengan subkompetensi ini. |
| `2d2ef659-9116-4ee3-ad96-161b855b5b4f` | `BI_TXT_04` — mengidentifikasi informasi tersurat | `pass` | Bentuk PGK meminta murid menilai apakah jawaban suatu pertanyaan dapat ditemukan secara eksplisit. Dua pertanyaan faktual didukung teks; pertanyaan tentang perasaan si bungsu tidak dijawab secara eksplisit. Kunci konsisten dengan stimulus. |
| `2f2c67ff-cab4-4488-a28a-1868ec70eacb` | Kandidat `BI_INF_01` — menyimpulkan hubungan peristiwa/alasan | `revise` | Pertanyaan “mengapa” meminta hubungan sebab/alasan tindakan tokoh. Mapping saat ini ke `BI_INF_02` tidak presisi karena node itu khusus menyimpulkan perubahan objek, karakter, atau latar. Pindahkan kandidat ke `BI_INF_01` sebagai `proposed`, dengan alasan berbasis hubungan peristiwa. |
| `33753844-7302-485f-a4f4-213c8c8b2473` | `BI_TXT_04` — mengidentifikasi informasi tersurat | `pass` | Pelaku yang memotong rambut Rara disebut eksplisit: ketua adat. Pertanyaan, stimulus, opsi, dan kunci konsisten. |
| `34bec279-e640-46fc-bd80-6ea4ca3a026b` | Kandidat `BI_INF_01` — menyimpulkan informasi/peristiwa | `revise` | Murid menyimpulkan latar waktu “sore” dari petunjuk matahari condong ke barat dan konteks waktu. Mapping saat ini ke `BI_TXT_02` tidak cocok karena node tersebut menguji identifikasi objek melalui kosakata. Gunakan `BI_INF_01` sebagai kandidat inferensi, status tetap `proposed`. |
| `34f4a415-ab2c-48a7-985d-5135d752f6a9` | `BI_TXT_03` — menyusun informasi dalam ikhtisar/bagan | `hold_visual` | Tuntutan memilih bagan sesuai laporan pengamatan cocok dengan subkompetensi penyajian ulang informasi. Namun keempat opsi berupa URL gambar dan belum diperiksa secara visual pada audit ini. Tahan kunci dan paket soal sampai tiap gambar diverifikasi, termasuk perbedaan antaropsi dan keterbacaan. |
| `35e94b60-9e9d-4523-b25c-ed9dfa52515c` | `BI_INF_01` — menyimpulkan peristiwa dalam teks | `pass` | Menentukan awal konflik memerlukan pemahaman urutan peristiwa. Kunci “Tino menyadari mobil mainannya hilang” merupakan pemicu konflik yang didukung alur. |
| `3659e089-1363-4f00-b8a2-5d97516f07cb` | `BI_INF_01` — menyimpulkan ide pokok/gagasan utama | `pass` | Fokus utama teks adalah kota berkelanjutan beserta ciri dan manfaatnya. Opsi kunci merangkum keseluruhan bacaan, bukan hanya satu rincian paragraf. |
| `373b130b-2436-41d4-b024-a4bc2f9f2411` | `BI_INF_01` — menyimpulkan nilai dalam teks | `revise` | Pertanyaan nilai moral dan kunci sesuai cerita. Namun hint menyebut sampiran, isi, dan rima pantun, padahal stimulus berupa cerita kura-kura dan bebek. Ganti hint agar mengarahkan murid pada tindakan kura-kura saat menolong anak bebek; jangan mengubah kunci. |
| `386ee10b-237f-4c6a-baf3-877dc3e8b591` | `BI_INF_01` — menyimpulkan pesan/nilai dalam teks | `pass` | Murid menyimpulkan maksud puisi tentang arti kehadiran sahabat. Pernyataan yang sesuai didukung isi puisi. Fokus pada pemaknaan pesan, bukan klasifikasi bentuk puisi. |

## Ringkasan batch

- 6 `pass`
- 5 `revise`
- 1 `hold_visual`
- 0 `approved`
- 0 `out_of_scope`
- 0 butir dihapus

## Prioritas tindak lanjut

1. Perbaiki kandidat mapping yang tidak presisi: `2ada27c9` ke `BI_TXT_01`; `2f2c67ff` dan `34bec279` ke `BI_INF_01`. Semua tetap `proposed` dan memerlukan reviewer.
2. Revisi redaksi “amanat cerita” pada `2acaa543` karena stimulusnya teks informasi.
3. Perbaiki hint yang tidak relevan pada `373b130b`.
4. Periksa aset visual seluruh opsi `34f4a415` sebelum soal dapat dipakai.
5. Lanjutkan audit batch berikutnya; jangan menyamakan label legacy dengan kerangka resmi.

## Sumber

- Perkaban Kepala BSKAP Nomor 047/H/AN/2025: https://pusmendik.kemendikdasmen.go.id/uploads/regulasi/6023_Salinan%20Perkaban%20Nomor%2047%20Tahun%202025%20tentang%20Kerangka%20Asesmen%20TKA_SD_MI%20dan%20SMP_MTs.pdf
- Matriks kerangka resmi SD Bahasa Indonesia: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sd/?jenis=mata-pelajaran-wajib&mapel=bahasa-indonesia
