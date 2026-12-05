# PANDU TKA V1.1 — Fondasi Database Kompetensi

Status: diterapkan pada proyek Supabase yang sudah digunakan PANDU TKA; belum dihubungkan ke antarmuka siswa/staf.

## Prinsip keselamatan

- Tidak membuat proyek atau development branch Supabase berbayar.
- Perubahan hanya menambahkan tabel baru dengan awalan `tka_`.
- Tidak mengubah atau menghapus tabel V1: `question_bank`, `assessment_sessions`, `student_drill_logs`, dan tabel operasional lain.
- Tidak mengubah Edge Function `panduin-api`.
- Tidak menyalin, mengubah, atau menghapus data siswa/hasil ujian.
- Semua tabel baru mengaktifkan RLS, tidak memiliki policy publik, dan mencabut hak `anon` serta `authenticated`; akses diberikan hanya kepada `service_role` untuk tahap integrasi server berikutnya.

## Tabel baru

| Tabel | Fungsi |
|---|---|
| `tka_framework_versions` | Menyimpan versi kerangka resmi per jenjang dan mata pelajaran, termasuk sumber, tanggal, dan status verifikasi |
| `tka_competency_nodes` | Menyimpan hierarki elemen, subelemen, kompetensi, subkompetensi, indikator, dan level kognitif |
| `tka_question_competency_mappings` | Menyimpan usulan dan hasil peninjauan hubungan soal lama dengan node kompetensi |
| `tka_mapping_review_events` | Menyimpan riwayat keputusan peninjauan pemetaan |

## Aturan pemetaan

- Status pemetaan: `proposed`, `in_review`, `approved`, atau `rejected`.
- Peran pemetaan: `primary` atau `secondary`.
- Confidence dibatasi pada rentang 0 sampai 1.
- Satu soal hanya boleh memiliki satu pemetaan utama berstatus approved.
- Relasi ke `question_bank` menggunakan `ON DELETE RESTRICT`, sehingga soal tidak dapat terhapus jika sudah dipetakan.
- Versi kerangka harus berstatus `verified` sebelum dipakai sebagai dasar pemetaan final.

## Audit peninjauan

- Setiap pemetaan awal menghasilkan satu event `proposed` pada `tka_mapping_review_events`.
- Perubahan status otomatis menambahkan event dengan status lama, status baru, reviewer, dan catatan.
- Event review bersifat immutable: update/delete ditolak oleh trigger.
- Pemetaan tidak dapat dihapus; gunakan status `rejected` bila kandidat tidak layak.
- Perubahan ke `in_review`, `approved`, atau `rejected` wajib menyertakan `reviewer_ref` dan `review_note`.

## Verifikasi setelah migrasi

- Keempat tabel tersedia.
- RLS aktif pada seluruh tabel.
- Tidak ada policy tabel yang membuka akses klien.
- Hak SELECT untuk `anon` dan `authenticated` tidak diberikan; `service_role` memiliki akses untuk integrasi server.
- Seluruh 394 pemetaan awal masih berstatus `proposed`; belum ada yang disetujui. Masing-masing memiliki event awal pada log review.
- Tidak ada metadata soal V1 yang ditulis ulang atau dipindahkan.

## Tahap integrasi berikutnya

1. Transkripsikan kerangka Pusmendik sesuai dokumen resmi per jenjang dan mapel.
2. Tinjau ulang taksonomi dan sumber sebelum versi kerangka diberi status `verified`.
3. Buat proses pemetaan soal dalam status usulan terlebih dahulu; jangan otomatis menyetujui hasil klasifikasi heuristik.
4. Bangun endpoint server-side terpisah dan kebijakan akses yang diuji. Jangan menambahkan akses langsung ke tabel ini dari browser.
5. Hubungkan laporan diagnosis dan rekomendasi setelah kualitas pemetaan serta bukti jawaban tervalidasi.
