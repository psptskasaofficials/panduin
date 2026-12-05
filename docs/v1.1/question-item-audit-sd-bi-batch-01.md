# PANDU TKA V1.1 — Audit Butir SD Bahasa Indonesia Batch 01

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: 12 butir aktif SD Bahasa Indonesia, dibaca langsung dari `question_bank` dan dibandingkan dengan mapping proposed serta node SD Bahasa Indonesia.  
Sumber primer: Perkaban Kepala BSKAP Nomor 047/H/AN/2025 (24 Juli 2025), khususnya halaman 9–10; cross-check matriks resmi Pusmendik SD Bahasa Indonesia.

## Batas audit

- Audit ini hanya menilai kecocokan isi, stimulus, bentuk soal, dan kandidat kompetensi.
- Semua mapping tetap `proposed`; tidak ada yang disetujui.
- Tidak ada soal, kunci, pembahasan, hasil ujian, atau log latihan yang diubah/dihapus.
- Butir yang belum dapat dipastikan ditahan, bukan dihapus.
- Status `out_of_scope` hanya boleh diberikan bila ketidakcocokan dengan kerangka resmi sudah terbukti, bukan karena mapping belum ada atau indikator legacy terlalu umum.

## Hasil per butir

| Question ID | Kandidat kompetensi | Hasil | Temuan dan tindak lanjut |
|---|---|---|---|
| `038b93d4-54f1-431b-9cfa-bb9baa20e511` | `BI_EVA_02` — menilai kesesuaian antarunsur/antarinformasi | `hold_visual` | Pertanyaan secara eksplisit meminta murid menilai gambar jalan kota, tetapi rekaman stimulus yang diperiksa hanya berisi teks; belum ada aset gambar yang dapat diperiksa pada payload soal. Tahan sampai gambar yang dimaksud ditemukan dan dipastikan tampil pada UI. |
| `040833dd-35b9-4131-8912-6740663caaf3` | `BI_TXT_03` — menyusun kembali informasi dalam ikhtisar/bagan | `revise` | Tuntutan ringkasan sesuai subkompetensi. Dua opsi mengandung kata yang menempel tanpa spasi (mis. “bermainboladanmenjadi”, “pengunjungdan”). Perbaiki tipografi opsi dan cek ulang kunci sebelum digunakan. |
| `080d0c1a-d6d4-4e98-8761-3866dff5f769` | `BI_TXT_04` — mengidentifikasi informasi tersurat | `pass` | Pertanyaan menanyakan bentuk yang ditiru tokoh ketika bermain dengan Heksagonal; jawaban “Bunga” dinyatakan eksplisit pada stimulus. |
| `0d43ae26-317e-491c-bbb6-5a94896a3843` | `BI_TXT_03` — menyusun kembali informasi | `insufficient_evidence` | Mengurutkan kalimat agar menjadi paragraf padu masih berdekatan dengan penyusunan ulang informasi, tetapi tidak secara eksplisit menghasilkan ikhtisar/bagan. Pertahankan sebagai kandidat dan tinjau konsistensi dengan definisi indikator resmi sebelum persetujuan. |
| `10351b06-700b-4546-84e8-74a3604e0aed` | `BI_INF_01` — menyimpulkan amanat/nilai | `revise` | Kompetensi amanat pantun sesuai. Opsi pertama mengandung salah ketik/pengulangan “sehatat itu mahal”; perbaiki redaksi tanpa mengubah maksud distraktor, lalu validasi kembali kunci kategori. |
| `17609d67-783e-404a-8a3f-d02d8271a2c8` | `BI_TXT_03` — menyajikan kembali informasi dalam bagan | `hold_visual` | Pertanyaan dan semua opsi bergantung pada empat gambar bagan. Payload hanya menyimpan URL gambar di dalam opsi; setiap aset harus dibuka dan diperiksa keterbacaan serta perbedaan kontennya sebelum kunci disahkan. |
| `1818e97e-33ce-4f88-a8d2-631d53b770cc` | Saat ini `BI_EVA_02` | `insufficient_evidence` | Butir menilai kaidah penulisan kata depan pada kalimat terpisah, bukan secara jelas pemahaman bacaan. Belum cukup dasar untuk menyatakan butir ini sesuai dengan subkompetensi membaca resmi; karantina dari diagnosis sampai ada justifikasi resmi yang kuat. Jangan hapus dulu. |
| `1e28f095-7c7d-4044-9a56-4cafd5df31ed` | `BI_TXT_01` — kosakata umum/khusus | `pass` | Frasa “mengarungi laut” dan “melempar jala” digunakan sebagai petunjuk kosakata yang menunjukkan pekerjaan nelayan; kandidat kompetensi masih masuk akal. |
| `1e309ddc-4a48-4a0b-87b3-3a82b1ffa49b` | Saat ini `BI_INF_02`; kandidat yang lebih tepat `BI_EVA_03) | `revise` | Pertanyaan meminta respons/perasaan emosional tokoh setelah mendengar penjelasan ayah. Ini cocok dengan subkompetensi resmi “Menyimpulkan respons emosional terhadap unsur teks fiksi” (`BI_EVA_03`), bukan perubahan karakter/objek (`BI_INF_02`). Perbarui hanya kandidat mapping menjadi `proposed` ke `BI_EVA_03`; jangan mengubah status menjadi approved. |
| `1fa92830-edd5-44de-a926-26d55a1de08a` | `BI_INF_01` — menyimpulkan amanat/nilai | `pass` | Pertanyaan meminta pesan cerita; stimulus mendukung simpulan bahwa alam perlu dijaga dan memberi ketenangan. |
| `260a7e54-33dd-423e-b879-a9cba56e1a37` | `BI_INF_01` — menyimpulkan peristiwa/nilai | `pass` | Pertanyaan meminta peristiwa yang mendorong tokoh memahami pentingnya bersyukur; bukti ada pada paragraf akhir. |
| `26274a2a-f399-4339-bb32-13d6bea0c832` | `BI_TXT_04` — mengidentifikasi informasi tersurat | `pass` | Alasan keunikan bakwan (pengaruh budaya dan variasi nama daerah) dinyatakan eksplisit pada teks. |

## Ringkasan batch

- 4 `pass`
- 3 `revise`
- 2 `hold_visual`
- 2 `insufficient_evidence`
- 1 `revise` untuk kandidat mapping yang lebih tepat (termasuk dalam hitungan revise di atas)

Tidak ada butir yang terbukti `out_of_scope` atau `reject` pada batch ini. Tidak ada penghapusan.

## Keputusan teknis

1. Semua hasil audit tetap berada pada level usulan; mapping database tidak dinaikkan menjadi `approved`.
2. Kandidat mapping untuk `1e309ddc-4a48-4a0b-87b3-3a82b1ffa49b` perlu diarahkan ke `BI_EVA_03` dalam status `proposed`, setelah perubahan dicatat dengan audit trail.
3. Dua butir visual tidak boleh masuk paket/diagnosis sampai aset diperiksa.
4. Butir kaidah penulisan `1818e97e-33ce-4f88-a8d2-631d53b770cc` tidak boleh dihitung sebagai bukti kompetensi membaca sampai kecocokan kerangka dibuktikan.
5. Lanjutkan audit per-ID pada sisa butir SD Bahasa Indonesia, kemudian SD Matematika, SMP Bahasa Indonesia, dan SMP Matematika. SMA/SMK tetap ditahan.

## Sumber

- Perkaban Kepala BSKAP Nomor 047/H/AN/2025, ditetapkan 24 Juli 2025: https://pusmendik.kemendikdasmen.go.id/uploads/regulasi/6023_Salinan%20Perkaban%20Nomor%2047%20Tahun%202025%20tentang%20Kerangka%20Asesmen%20TKA_SD_MI%20dan%20SMP_MTs.pdf
- Matriks kerangka resmi SD Bahasa Indonesia: https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sd/?jenis=mata-pelajaran-wajib&mapel=bahasa-indonesia
- Buletin Asesmen Vol. 27 Edisi 2 Tahun 2025, tabel kompetensi/subkompetensi Bahasa Indonesia: https://pusmendik.kemendikdasmen.go.id/uploads/buletin/2025_12_Buletin_Asesmen_Vol_27_2025.pdf
