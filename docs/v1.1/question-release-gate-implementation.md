# PANDU TKA V1.1 — Question Release Gate

Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
PR: #11 — tetap Draft, belum merge

## Implementasi

Migrasi `20261205233107_v1_1_question_release_gate.sql` menambahkan dua tabel V1.1-only:

- `public.tka_v1_1_question_release_gate`: status pemeriksaan konten per question ID.
- `public.tka_v1_1_question_release_gate_events`: jejak append-only untuk perubahan status.

Migrasi melakukan backfill terhadap 304 soal aktif SD/SMP Bahasa Indonesia dan Matematika. Seluruhnya dimulai pada status `pending_review` (fail-closed). Tidak ada perubahan pada `question_bank.is_active`, isi soal, kunci, atau riwayat pengerjaan siswa.

## Aturan pelepasan

Satu soal hanya dapat dinyatakan layak untuk alur V1.1 jika seluruh syarat berikut terpenuhi:

1. Soal masih aktif dan berada dalam cakupan SD/SMP Bahasa Indonesia atau Matematika.
2. Status review konten adalah `content_pass`.
3. Mapping utama berstatus `approved`.
4. Versi framework yang menaungi node mapping berstatus `verified`.

Status `pending_review`, `revised_pending_recheck`, `hold_visual`, `hold_source`, `hold_evidence`, dan `hold_safety` selalu ditolak. Data gate yang tidak ditemukan juga ditolak. Tidak ada fallback ke label kompetensi lama.

Fungsi database `tka_v1_1_question_is_releasable(uuid)` memakai `SECURITY INVOKER`, dan hanya `service_role` yang diberi hak eksekusi. Tabel menggunakan RLS + FORCE RLS; `anon` dan `authenticated` tidak memiliki hak akses langsung. Tabel event hanya menerima SELECT/INSERT dari service role, tanpa UPDATE/DELETE.

## Status rekonsiliasi item-level terbaru

Seluruh 304 ID aktif SD/SMP sudah direkonsiliasi dengan laporan audit item-level dan pemeriksaan ulang. Tidak ada lagi baris `pending_review`.

| Status gate | Jumlah |
|---|---:|
| `content_pass` | 154 |
| `revised_pending_recheck` | 44 |
| `hold_visual` | 87 |
| `hold_source` | 10 |
| `hold_evidence` | 5 |
| `hold_safety` | 4 |
| **Total** | **304** |
| Layak dilepas menurut fungsi DB | **0** |

Perbedaan dari ringkasan audit historis (149 pass, 49 revised, 106 hold) terjadi karena status gate adalah status pelepasan terkini setelah re-audit item-level, bukan penghitungan historis jenis perubahan. Lima butir Matematika SD pada batch pertama dinilai ulang: petunjuk/kunci yang sudah dapat diverifikasi dipisahkan dari dua butir yang masih perlu revisi dan empat butir yang tetap ditahan karena bukti visual.

Empat ID yang salah ketik di laporan SMP Bahasa Indonesia batch 02 dicocokkan ulang melalui teks soal dan stimulus pada database sebelum status dipindahkan ke ID yang benar. Batch 06 SMP Bahasa Indonesia (8 soal) dan batch 01 Matematika SD (12 soal) kini memiliki laporan item-level tersendiri. Lihat `docs/v1.1/question-release-gate-manifest-reconciliation.md`.

## Verifikasi

Pemeriksaan langsung Supabase setelah migrasi:

- 304 baris gate untuk 304 soal aktif dalam scope.
- 304 event awal tercatat.
- 0 soal lolos fungsi release gate.
- FORCE RLS aktif.
- Hak SELECT tabel untuk `anon` dan `authenticated`: false.
- Hak EXECUTE fungsi untuk `anon` dan `authenticated`: false.
- Hak EXECUTE fungsi untuk `service_role`: true.

Tes PostgreSQL 17 untuk migrasi, backfill, audit event, hak akses, fail-closed, serta satu fixture yang memenuhi semua syarat ditambahkan ke workflow CI. Unit test juga menguji agar item held/pending tidak menyumbang bukti diagnosis.

## Batas keselamatan dan rilis

- Generator soal V1.1 tetap nonaktif.
- Tidak ada perubahan pada V1, RPC V1, atau jalur produksi.
- Tidak ada soal atau riwayat siswa dihapus/dinonaktifkan.
- PR #11 tetap Draft; tidak ada merge atau deployment.
- Advisor Supabase menandai tabel gate sebagai RLS-enabled tanpa policy. Ini disengaja karena akses klien langsung ditutup; akses hanya melalui backend service role.

## Status framework dan mapping terbaru

- Keempat framework SD/SMP kini berstatus `verified` setelah rekonsiliasi 54 node terhadap Perkaban 047/H/AN/2025 dan portal Pusmendik. Detail: `docs/v1.1/official-framework-structural-validation.md`.
- Untuk 304 soal aktif dalam scope, latest primary mapping: 298 `proposed`, 2 `rejected`, 4 `unmapped`, dan 0 `approved`.
- Gate konten sudah memiliki status item-level untuk 304/304 soal; 0 soal dapat dilepas karena belum ada mapping utama `approved`. Status framework yang verified tidak otomatis menyetujui mapping.

## Langkah berikutnya

Rekonsiliasi manifest 304 ID dari laporan batch ke status gate, dengan validasi total 149 `content_pass`, 49 `revised_pending_recheck`, dan 106 hold. Setelah itu, review mapping satu per satu dan hanya setujui jika ada bukti yang mendukung kecocokan kompetensi. Status konten `content_pass` tidak dengan sendirinya menyetujui mapping atau mengaktifkan diagnosis.
