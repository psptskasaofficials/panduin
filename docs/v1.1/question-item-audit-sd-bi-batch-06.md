# PANDU TKA V1.1 — Audit Butir SD Bahasa Indonesia Batch 06

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: 12 butir aktif SD Bahasa Indonesia berikutnya setelah batch 01–05.

## Hasil per butir

| Question ID | Hasil | Temuan dan tindak lanjut |
|---|---|---|
| `ca2fedd8-0dc8-4cf5-9a2b-8dd6538cc336` | Pass | Percakapan menjelaskan bahwa air sungai kotor mengandung kuman dan dapat menyebabkan penyakit; menjaga sungai bersih mendukung penggunaan air yang sehat. Hint diperjelas. |
| `d429c14e-85cc-4d6e-a2be-843c5846bace` | Pass | Kedua teks menyatakan bahwa buku menyediakan informasi dan ilmu pengetahuan. Hint diperjelas untuk membandingkan gagasan kedua teks. |
| `e872085d-1ee3-45cb-857d-6b801eefbc02` | Pass | Latar tempat drama disebut eksplisit pada pembuka, yaitu taman kota. Hint yang sebelumnya merujuk pantun diperbaiki. |
| `ec73e70a-8c99-429f-9015-e8de4c34607b` | Revised | Opsi “kikir menjadi rendah hati” tidak setepat perubahan yang benar-benar ditunjukkan cerita. Diubah menjadi “kikir menjadi dermawan”; kunci [true,true,false] dipertahankan. |
| `f7107857-0aea-4908-a25c-e066efb8b452` | Revised | Amanat “jangan bermain di taman saat angin kencang” tidak cukup didukung cerita. Opsi tersebut diganti menjadi “mengabaikan orang yang membutuhkan bantuan” dan kunci diubah menjadi [false,true,true]. |
| `f881cd5c-b5f4-4b16-9786-c8d8638d609a` | Pass | Kepala desa pergi ke Gunung Karang untuk menjalankan petunjuk pengemis dan mencari kesembuhan; bukan sekadar menyegarkan badan. |
| `59619e24-7d78-4e7b-b324-3566fcc550a0` | Revised mapping | Butir membedakan kategori umum “sayuran/bumbu masakan” dari contoh khusus “wortel”. Kandidat dipindahkan dari `BI_EVA_02` ke `BI_TXT_01`, tetap `proposed`. Hint diperjelas. |
| `67f4b9ed-5740-498b-a43e-b5a4c61cc1e4` | Revised stem/key | Istilah “kosakata umum” membuat beberapa opsi sama-sama masuk akal. Stem diperjelas menjadi kosakata khusus bidang pendidikan; “TKA” menjadi jawaban khusus yang dimaksud. Kunci berubah dari C ke D. |
| `6c2e919e-1ee9-48e6-aa3a-0f469cc6cd6e` | Pass | “Bermuka masam” berarti cemberut dan “buah tangan” berarti oleh-oleh; kunci [true,true,false] konsisten. Hint diperjelas untuk kedua ungkapan. |
| `6cc07314-f79e-48c0-9f28-59b479d49733` | Pass | Petunjuk menanam padi, tanah berlumpur, pematang, dan traktor mengarah ke sawah. Hint diperbaiki agar sesuai konteks. |
| `72fc463f-0b8a-4b92-b051-1261ba1c7611` | Revised mapping | Watak rajin dan tekun disimpulkan dari tindakan Dian. Kandidat dipindahkan dari `BI_TXT_04` ke `BI_INF_01`, tetap `proposed`; hint diperjelas. |
| `7788c00c-7d31-466f-8427-ec87e3d78240` | Pass | Pidato secara eksplisit menganjurkan memilah sampah, menggunakan bank sampah, dan mengurangi plastik sekali pakai. Hint diperbaiki. |

## Perubahan Supabase yang diverifikasi

- `ec73e70a-8c99-429f-9015-e8de4c34607b`: opsi perubahan karakter diperjelas menjadi “kikir menjadi dermawan”.
- `f7107857-0aea-4908-a25c-e066efb8b452`: distraktor dan kunci diperbaiki; hanya sikap saling menolong dan berterima kasih yang dinilai sesuai.
- `59619e24-7d78-4e7b-b324-3566fcc550a0`: kandidat mapping `BI_TXT_01`, tetap proposed.
- `67f4b9ed-5740-498b-a43e-b5a4c61cc1e4`: stem dan kunci diperjelas; opsi D (TKA) adalah istilah khusus pendidikan.
- `72fc463f-0b8a-4b92-b051-1261ba1c7611`: kandidat mapping `BI_INF_01`, tetap proposed.
- Hint diperbaiki untuk `ca2fedd8`, `d429c14e`, `e872085d`, `6c2e919e`, `6cc07314`, dan `7788c00c`.

Perubahan dibaca ulang dari Supabase. Tidak ada soal atau riwayat jawaban siswa yang dihapus.

## Ringkasan batch

- 7 pass
- 5 revise
- 0 hold
- 0 mapping approved
