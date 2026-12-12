# PANDU TKA V1.1 — Audit Butir SD Bahasa Indonesia Batch 07

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: 12 butir aktif SD Bahasa Indonesia berikutnya setelah batch 01–06.

## Hasil per butir

| Question ID | Hasil | Temuan dan tindak lanjut |
|---|---|---|
| `af61a449-64f4-4acb-85dd-925bf5d81675` | Revised | Peristiwa (2) sebelumnya juga dapat dianggap relevan karena membahas membantu membereskan buku. Agar pasangan jawaban tunggal, pernyataan (2) diubah menjadi Sari melihat buku berserakan tetapi memilih tidak membantu. Kunci (1) dan (4) tetap. |
| `b64bb6b2-79e9-4e67-9899-ff1f0f83d129` | Pass | Petunjuk dermaga, kapal yang berlayar/berlabuh, ikan, dan perantau mengarah pada pelabuhan. Spasi dan keterbacaan stimulus diperbaiki. |
| `bb4cf612-3a68-497c-810a-3e4e977543c8` | Pass | Laporan menyebut kebersihan bervariasi, aktivitas tawar-menawar ramai, dan petugas rutin membersihkan sampah; kunci [false,true,true] konsisten. |
| `de1471ff-40c8-40a6-a9c3-9b202d600f5c` | Pass | Perubahan mentega padat menjadi cair karena panas sepadan dengan cokelat yang dilelehkan di atas air mendidih. Ejaan “di atas” diperbaiki dan hint diperjelas. |
| `e7a37157-1652-481f-aab6-dd49cca41696` | Pass | “Tinggi hati” bermakna angkuh/sombong; pasangan nomor (2) dan (3) benar. Spasi kata yang tergabung diperbaiki. |
| `fac7dfa4-0f72-45c6-9866-5862cfa7dac4` | Pass | Pernyataan (3) tentang serat dan pencernaan serta (4) tentang zat besi/pencegahan anemia didukung bacaan. Ejaan/spasi stimulus diperbaiki. |
| `56461a51-847a-401f-99ef-5bc5a7c3c803` | Revised | Tindakan Mala menunjukkan kepedulian terhadap sekitar. Opsi “bertindak cepat tanpa ragu” juga dapat dianggap benar, sehingga diganti dengan distraktor “mementingkan diri sendiri”. Kunci C dipertahankan. Stimulus dirapikan. |
| `5bfd5f25-46f0-4fdb-b94c-6158976af067` | Pass | Tanggapan Dido sejalan dengan pidato yang mengajak generasi muda menjaga budaya agar tidak hilang akibat globalisasi. Spasi pada opsi diperbaiki. |
| `60cc947c-482e-41e1-8afc-9fd3d70c6906` | Pass | Penutup yang tepat mengajak orang tua dan sekolah melanjutkan kerja sama demi tujuan pendidikan; hint diperjelas. |
| `703474d0-c87f-4cdc-95aa-91f28ceffe72` | Pass | Pernyataan (1) dan (2) benar; (3) salah karena domba ketakutan saat kuda meloncat, bukan saat mendengar ringkikan; (4) salah karena kulit harimau ditemukan sebelum kuda masuk hutan. Hint diperbaiki. |
| `7615ac5d-a5ef-4414-83f7-1ac9c99e34f6` | Revised — key corrected | Tindakan mendaur ulang kaleng bekas agar tidak menjadi wadah genangan air relevan untuk pencegahan DBD. Pernyataan (3) diperjelas dan kunci berubah dari [true,true,false] menjadi [true,true,true]. Pembahasan dan hint diselaraskan. |
| `7d872d7f-dd6b-48db-9619-a9d17de5746b` | Pass | Teks menyebut buah-buahan Indonesia memiliki rasa yang enak dan kandungan gizi; opsi C merupakan simpulan yang didukung. |

## Perubahan Supabase yang diverifikasi

- `af61a449-64f4-4acb-85dd-925bf5d81675`: pernyataan (2) diperjelas agar tidak menjadi jawaban relevan kedua.
- `56461a51-847a-401f-99ef-5bc5a7c3c803`: distraktor D diganti agar hanya nilai “peduli terhadap sekitar” yang tepat.
- `7615ac5d-a5ef-4414-83f7-1ac9c99e34f6`: pernyataan (3), kunci, pembahasan, dan hint diperbaiki; seluruh tiga tindakan kini sesuai dengan pencegahan genangan/DBD.
- Stimulus/opsi/hint diperbaiki pada butir terkait ejaan dan kesesuaian petunjuk sebagaimana tercantum di atas.

Semua perubahan dibaca ulang dari Supabase. Tidak ada soal atau riwayat jawaban siswa yang dihapus.

## Ringkasan batch

- 9 pass
- 3 revise
- 0 hold
- 0 mapping approved
