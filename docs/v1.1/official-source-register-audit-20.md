# PANDU TKA V1.1 — Register Sumber Resmi dan Gerbang Audit #20

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Status: dokumentasi riset; tidak mengubah database atau kode aplikasi.

## 1. Tujuan

Dokumen ini menetapkan urutan sumber resmi, cakupan kerangka, dan gerbang verifikasi untuk pekerjaan setelah Audit #19. Dokumen ini bukan pengesahan kerangka atau pemetaan soal. Semua status database tetap mengikuti Audit #19: versi kerangka `draft`, pemetaan `proposed`, dan generator nonaktif.

## 2. Register sumber primer yang telah diperiksa

| ID | Sumber | Penggunaan | Catatan verifikasi |
|---|---|---|---|
| SRC-01 | Portal TKA Pusmendik — https://pusmendik.kemendikdasmen.go.id/tka/ | Definisi program, mata uji, bentuk soal, tujuan | Portal utama; periksa ulang tanggal akses saat audit lanjutan |
| SRC-02 | Kerangka SD — https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sd/ | Struktur resmi SD/MI dan kompetensi mapel | Halaman interaktif; catat mapel, muatan, kompetensi, contoh |
| SRC-03 | Kerangka SMP — https://pusmendik.kemendikdasmen.go.id/tka/kerangka/smp/ | Struktur resmi SMP/MTs dan kompetensi mapel | Halaman interaktif; catat mapel, muatan, kompetensi, contoh |
| SRC-04 | Kerangka SMA — https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sma/ | Mapel wajib dan pilihan SMA/MA serta struktur kompetensi | Jangan anggap seluruh kerangka SMA otomatis berlaku untuk semua mapel SMK |
| SRC-05 | Repositori unduhan TKA — https://pusmendik.kemendikdasmen.go.id/tka/unduhan/ | Dokumen regulasi dan kerangka yang dapat diunduh | Portal menampilkan Perkaban 47/2025, Perka BKPDM 1/2026, Perka BSKAP 45-H/AN/2025, Kepmendikdasmen 56/2026, dan Juknis TKA-AN 2026 |
| SRC-06 | Kepmendikdasmen Nomor 56 Tahun 2026 — tersedia melalui SRC-05 | Pedoman penyelenggaraan TKA dan AN 2026; daftar mata uji dan tata penyelenggaraan | Pasal/bagian dan halaman harus direkam pada crosswalk dokumen |
| SRC-07 | Peraturan Kepala BKPDM Nomor 1 Tahun 2026 — tersedia melalui SRC-05 | Kerangka asesmen khusus SMK/MAK, terutama Teori Kompetensi Kejuruan | Wajib diperlakukan sebagai sumber tersendiri untuk program keahlian |

## 3. Cakupan mata uji yang harus dimodelkan

Berdasarkan portal TKA dan Kepmendikdasmen Nomor 56 Tahun 2026:

- SD/MI/sederajat: Bahasa Indonesia dan Matematika.
- SMP/MTs/sederajat: Bahasa Indonesia dan Matematika.
- SMA/MA/sederajat: Bahasa Indonesia, Matematika, Bahasa Inggris, serta dua mata pelajaran pilihan.
- SMK/MAK: Bahasa Indonesia, Matematika, Bahasa Inggris, serta dua mata pelajaran pilihan; pilihan Teori Kompetensi Kejuruan harus sesuai program keahlian peserta.
- Daftar pilihan SMA dan SMK tidak boleh disatukan tanpa aturan cakupan: pedoman 2026 membedakan daftar pilihan (1)–(19) untuk SMA/MA dan (1)–(20) untuk SMK/MAK.

Konsekuensi untuk registry:
1. Tambahkan cakupan SMA Bahasa Indonesia dan SMA Matematika sebagai kebutuhan registry yang belum terpenuhi pada Audit #19.
2. Pertahankan Bahasa Inggris wajib SMA dan SMK sebagai cakupan yang dapat dibandingkan, bukan bukti bahwa butir legacy berlabel SMA/SMK otomatis valid untuk keduanya.
3. Buat cakupan terpisah untuk Teori Kompetensi Kejuruan SMK/MAK berdasarkan program keahlian. Jangan mengisi node kejuruan dari kerangka mata pelajaran umum.
4. Daftar mapel pilihan lain perlu dimodelkan sebagai cakupan tersendiri hanya ketika sumber kerangka primer dan kebutuhan produk sudah diputuskan; jangan membuat node kompetensi dari nama mapel saja.

## 4. Urutan otoritas sumber

Jika ada perbedaan atau perubahan:
1. Regulasi resmi yang berlaku (termasuk perubahan/pedoman terbaru) menentukan cakupan dan tata penyelenggaraan.
2. Peraturan kerangka asesmen spesifik jenjang/mapel/program keahlian menjadi sumber struktur kompetensi.
3. Halaman interaktif Pusmendik menjadi cross-check redaksi, contoh, dan penyajian terkini.
4. Dokumen atau label internal bank soal hanya merupakan metadata legacy; tidak dapat mengesampingkan sumber primer.
5. Sumber sekunder hanya boleh membantu menemukan dokumen, bukan menetapkan kompetensi resmi.

Jangan menyimpulkan bahwa suatu regulasi telah dicabut hanya karena dokumen baru muncul. Catat status berlaku/perubahan berdasarkan teks regulasi atau keterangan resmi yang eksplisit.

## 5. Format crosswalk wajib per versi dan node

Sebelum status kerangka dinaikkan dari `draft`, setiap versi dan node harus mempunyai setidaknya:
- jenjang dan jenis satuan pendidikan;
- mata uji dan status wajib/pilihan;
- nomor, tahun, judul, penerbit, serta status regulasi sumber;
- tanggal dokumen dan tanggal akses;
- URL sumber primer;
- halaman, bagian, tabel, atau parameter halaman interaktif yang tepat;
- redaksi sumber resmi asli;
- redaksi internal yang diusulkan;
- jenis relasi (identik, parafrasa, pemecahan, penggabungan, atau interpretasi);
- catatan reviewer dan keputusan kurator.

Satu node internal tidak boleh menggabungkan beberapa kompetensi resmi yang berbeda tanpa relasi dan alasan yang terdokumentasi. Node tanpa rujukan halaman/bagian tetap belum terverifikasi.

## 6. Gerbang audit butir soal

Audit per butir harus memeriksa secara terpisah:
1. cakupan jenjang, mata uji, dan status wajib/pilihan;
2. kecocokan stimulus dan konteks;
3. kompetensi/subkompetensi yang benar-benar dituntut oleh pertanyaan;
4. proses kognitif berdasarkan kerangka resmi, bukan label internal;
5. bentuk soal (PG tunggal atau PG kompleks) dan kesesuaian skema jawaban;
6. seluruh opsi, kunci, dan pembahasan;
7. keunikan bukti dan ketergantungan antarbutir pada stimulus yang sama;
8. keterbacaan gambar, tabel, grafik, dan aset visual;
9. tingkat kesulitan empiris jika data respons memadai—jangan mengarang level kesulitan hanya dari intuisi;
10. hasil review manusia dan alasan keputusan.

Hasil audit per butir hanya boleh berupa: `pass`, `revise`, `hold_visual`, `insufficient_evidence`, atau `reject`. Status tersebut tidak sama dengan status persetujuan pemetaan di database.

## 7. Prioritas kerja setelah Audit #19

- P0: kumpulkan dan baca dokumen primer lengkap untuk kerangka Bahasa Indonesia dan Matematika SMA serta Bahasa Inggris SMA/SMK.
- P0: kumpulkan dan baca Peraturan Kepala BKPDM Nomor 1 Tahun 2026 beserta lampiran kerangka Program Keahlian SMK/MAK.
- P0: buat crosswalk sumber resmi untuk setiap versi kerangka yang sudah ada; identifikasi node salah, tidak lengkap, duplikat, atau tanpa sumber.
- P1: audit substansi butir bank soal per kelompok mata uji, dimulai dari butir yang sudah mempunyai kandidat mapping.
- P1: tahan butir dengan label jenjang gabungan, label SEMUA, atau aset visual yang belum diverifikasi.
- P1: audit kunci dan pembahasan terpisah dari audit kompetensi.
- P2: susun aturan bukti minimum dan rekomendasi belajar hanya setelah kompetensi dan mapping mendapat persetujuan kurator.

## 8. Batas keselamatan

- Tidak ada perubahan database, migration, RPC, Edge Function, atau deployment dalam pekerjaan dokumentasi ini.
- Tidak ada perubahan V1, bank soal, kunci, pembahasan, sesi ujian, atau log murid.
- Tidak ada mapping yang dipromosikan menjadi `approved`.
- Tidak ada framework yang dinaikkan menjadi `verified`.
- Generator tetap nonaktif.
- PR #11 tetap draft dan tidak digabung.
- Semua perubahan lanjutan yang menyentuh produksi memerlukan pemeriksaan dampak dan persetujuan sesuai gerbang keselamatan proyek.
