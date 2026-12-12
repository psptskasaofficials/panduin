# Audit Integrasi Diagnosis V1.1 — pembaruan 6 Desember 2026

## Kesimpulan

Jalur diagnosis V1.1 **sudah memiliki komponen UI murid, Edge Function khusus, kontrak sesi bertoken, serta jalur submit/persistensi terpisah pada kode**. Jadi, kesimpulan audit sebelumnya bahwa tidak ada jalur V1.1 di aplikasi perlu dikoreksi: portal khusus memang sudah diimpor dan dipasang pada halaman murid.

Namun integrasi tersebut **belum siap diaktifkan atau diuji end-to-end**. UI dan Edge Function masing-masing masih dikunci feature flag, belum ada bukti bahwa skema/RPC asesmen tersedia sebagai migration rilis pada branch ini, dan mapping approved yang diperlukan belum tersedia. Tidak boleh mengaktifkan flag atau mengarahkan murid ke jalur ini sebelum blocker tersebut ditutup.

## Bukti implementasi yang ditemukan

1. `src/components/V11StudentDiagnosticPortal.tsx` mengelola mulai tes, pemulihan sesi, autosave, submit, dan tampilan hasil. Komponen memanggil Edge Function `pandu-tka-v1-1-assessment`, bukan jalur submit V1.
2. `src/App.tsx` telah mengimpor dan memasang komponen tersebut untuk Bahasa Indonesia/Matematika. Pemilihan jalur V1.1 bergantung pada `VITE_PANDU_TKA_V1_1_DIAGNOSTIC_UI === 'true'`; jika tidak aktif, aplikasi tetap menggunakan `StudentExamPortal` V1.
3. `supabase/functions/pandu-tka-v1-1-assessment/index.ts` mempunyai feature gate server `PANDU_TKA_V1_1_DIAGNOSTIC_ENABLED`. Saat nilainya bukan `true`, endpoint menolak permintaan sebelum membuat koneksi database.
4. Endpoint V1.1 memverifikasi token ujian melalui `student_verify_exam_token`, memeriksa sekolah aktif dan jenjang SD/SMP, menerbitkan token sesi asesmen acak, menyimpan hash token, serta membatasi akses berikutnya dengan token tersebut.
5. Paket soal dibentuk dari primary mapping `approved`, node leaf dari framework `verified`, release gate `content_pass`, soal aktif/official, dan bank bersama. Kelayakan diperiksa ulang sebelum soal dikirim.
6. Jawaban, sesi, event, dan hasil menggunakan nama tabel/RPC khusus V1.1. Submit diproses melalui `tka_v1_1_submit_student_assessment`, bukan RPC ujian V1.
7. Tes endpoint dan transaksi tersedia di `tests/deno/v1_1_assessment_endpoint_test.ts`, `tests/deno/v1_1_assessment_answers_test.ts`, dan `tests/sql/v1_1_transactional_submit_test.sql`.

## Temuan dan blocker

### A. Skema asesmen masih berupa draft, belum migration rilis

File `docs/v1.1/student-diagnostic-persistence-schema-draft.sql` ternyata sudah memuat definisi lima tabel asesmen, tiga fungsi/RPC (dua fungsi persistensi dan submit, ditambah pemakaian fungsi token ujian yang sudah ada), indeks, RLS `FORCE ROW LEVEL SECURITY`, dan pembatasan akses tabel ke `service_role`. Draft ini secara eksplisit melarang penerapan ke project bersama/produksi.

Tes `tests/sql/v1_1_transactional_submit_test.sql` memuat draft tersebut dengan `\\ir`, lalu menguji autosave, resume jawaban, submit transaksional, idempotensi, dan penghitungan bukti. Ini bukti uji fixture SQL yang berguna, tetapi **belum membuktikan migration rilis sudah ada**: daftar `supabase/migrations/` belum memuat migration untuk lima tabel asesmen dan fungsi persistensinya. Tes SQL disposable bukan pengganti migration aplikasi.

Sebelum demo atau aktivasi, draft perlu ditinjau lalu dimasukkan ke migration yang dibuat melalui `supabase migration new` pada workspace yang memiliki Supabase CLI. Migration harus diuji dengan seluruh rantai migration pada database lokal/disposable. Jangan menerapkannya ke project Supabase aktif V1.

### B. Belum ada soal yang memenuhi syarat diagnosis

Snapshot audit mapping terakhir mencatat belum ada primary mapping berstatus `approved`. Karena itu endpoint akan mengembalikan `NO_ELIGIBLE_QUESTIONS`; ini adalah perilaku fail-closed yang benar. Jangan mengubah status mapping secara otomatis atau melonggarkan gate untuk membuat paket tes.

### C. Dua feature flag harus tetap nonaktif

- UI: `VITE_PANDU_TKA_V1_1_DIAGNOSTIC_UI` tidak boleh diaktifkan pada build pengguna sebelum kesiapan backend dan data terbukti.
- Server: `PANDU_TKA_V1_1_DIAGNOSTIC_ENABLED` tetap nonaktif pada environment yang belum memiliki migration, RPC, dan data layak.
- Jika UI aktif tetapi server belum siap, permintaan ditolak; tidak boleh melakukan fallback diam-diam ke submit V1 setelah murid mulai mengerjakan asesmen V1.1.

### D. Aturan diagnosis JS dan SQL telah dibandingkan secara statis; tes kontrak bersama masih diperlukan

`src/lib/v1_1DiagnosticAnalysis.mjs` dan fungsi submit SQL memakai ambang minimum tiga jawaban per kompetensi, batas kecenderungan 80%/60%, label rekomendasi, dan status indikasi awal yang selaras. SQL menghitung dari item unik per sesi (dibatasi `unique(session_id, question_id)`), sedangkan modul JS mendeduplikasi berdasarkan `questionId`. Edge Function memakai RPC SQL sebagai sumber hasil aktual; modul JS tidak dipanggil oleh Edge Function.

Keselarasan ini baru hasil inspeksi kode, bukan pembuktian runtime. Sebelum rilis, tambahkan tes kontrak parity dengan fixture yang sama untuk kedua implementasi, termasuk jawaban kosong/tidak valid, satu kompetensi dengan bukti di bawah tiga, beberapa kompetensi, dan pengurutan hasil. Unit tests modul JS saja tidak membuktikan perilaku RPC.

### E. Tombol hasil terakhir sebelumnya tidak dapat bekerja

Pada portal, tombol “Lihat hasil diagnosis terakhir” memanggil `get_latest_result` tanpa token sesi asesmen. Endpoint mensyaratkan token tersebut, sementara token baru diterbitkan setelah token ujian diverifikasi. Tombol dan handler yang tidak dapat digunakan telah dihapus. Murid yang sudah menyelesaikan tes dapat memasukkan kembali token ujian yang sama; endpoint akan memulihkan sesi selesai dan portal memuat hasil tersimpan.

## Pengamanan yang dipertahankan

- Tidak mengubah `StudentExamPortal`, RPC V1, skema/riwayat ujian V1, atau autentikasi login murid V1.
- Tidak mengubah soal, kunci, gate, mapping, atau riwayat jawaban.
- Tidak mengaktifkan generator AI, feature flag diagnosis, atau deployment.
- Tidak menjalankan migration atau query mutasi ke Supabase aktif.
- PR #11 tetap Draft dan tidak digabung.

## Urutan pekerjaan sebelum aktivasi

1. Buat migration asesmen V1.1 melalui Supabase CLI pada workspace yang tersedia dan tinjau seluruh DDL/RPC; jika CLI atau environment khusus belum tersedia, tahan pekerjaan migrasi dan jangan membuat migration manual.
2. Uji migration beserta RPC pada PostgreSQL disposable, termasuk RLS, kepemilikan hasil, token sesi, concurrency, resume, dan transaksi submit.
3. Bandingkan aturan hasil SQL dengan `v1_1DiagnosticAnalysis.mjs`; tetapkan satu sumber kebenaran dan tes kontrak yang sama.
4. Selesaikan kurasi dan keputusan mapping melalui Admin PANDU TKA secara sah. Jangan auto-approve.
5. Baru jalankan E2E pada environment V1.1 terpisah dengan akun uji, tanpa menyentuh project/produksi V1.
6. Aktifkan kedua feature flag hanya setelah seluruh tes dan pemeriksaan rilis lulus melalui keputusan aktivasi terpisah.

## Status

**BLOCKED — kode jalur UI dan Edge Function telah tersedia, tetapi kesiapan database, kelayakan bank soal, dan konsistensi aturan diagnosis belum terbukti.** UI/server flag tetap nonaktif. Audit ini merupakan inspeksi kode dan dokumen; bukan uji end-to-end terhadap Supabase.


## Pembatas lingkungan kerja saat tindak lanjut

Pada sesi tindak lanjut 6 Desember 2026, workspace eksekusi tidak menyediakan Supabase CLI maupun Docker, dan akses jaringan dari container tidak tersedia. Karena prosedur resmi mensyaratkan pembuatan file dengan `supabase migration new`, migration baru belum dibuat. Tidak ada upaya mengganti prosedur itu dengan nama timestamp buatan atau menerapkan SQL pada project aktif. Tindak lanjut aman berikutnya adalah menyediakan workspace/runner yang memiliki Supabase CLI dan PostgreSQL disposable, lalu membuat migration, menjalankan seluruh tes, dan memeriksa hasil CI.

## Validasi CI terbaru — 6 Desember 2026

Setelah audit di atas, GitHub Actions menjalankan workflow **Validate PANDU TKA V1.1 (no deployment)** pada commit kode `04db96bebe6a43f1b9c53d382138be9a1dc9e3a4` (run **#642**, ID `47623627353`). Status run: **success**.

Langkah yang berhasil, relevan dengan jalur diagnosis:
- TypeScript dan production build; lint; type-check Supabase Edge Functions.
- Uji autentikasi Edge Function V1.1 dan kepemilikan hasil.
- Uji isolasi endpoint konkuren dengan 1, 5, 10, dan 20 murid sintetis.
- Uji serialisasi jawaban dan kompatibilitas kunci jawaban.
- Uji aturan diagnosis kompetensi terverifikasi.
- Uji migration gate soal, framework resmi, dan persistensi submit asesmen transaksional pada PostgreSQL disposable.
- Uji guard persetujuan mapping khusus Admin.

Hasil ini menambah bukti bahwa kode dan SQL draft lolos rangkaian CI tersebut. **Hasil ini tidak mengubah status draft SQL menjadi migration rilis**, tidak membuktikan kesiapan project Supabase V1.1, tidak menyelesaikan ketiadaan mapping approved, dan bukan uji browser end-to-end. Tidak ada deployment.

Catatan lingkungan diperjelas: workspace lokal sesi ini tetap tidak memiliki Supabase CLI/Docker; runner CI menyediakan PostgreSQL disposable untuk tes yang tercantum di atas. Prosedur pembuatan migration resmi tetap belum dijalankan.

## Peninjauan keamanan alur sesi dan pemulihan jawaban

- Saat memulai, server memverifikasi token ujian melalui RPC V1 yang sudah ada, memeriksa identitas murid, sekolah aktif, jenjang SD/SMP, serta mata pelajaran yang didukung.
- Token sesi diagnosis dibuat acak 256-bit; yang disimpan pada tabel sesi hanya hash SHA-256. Endpoint berikutnya mengikat token tersebut ke satu assessmentId dan studentId.
- Pemulihan sesi terbuka menggunakan pembaruan hash token secara compare-and-swap terhadap hash lama. Ini mencegah dua permintaan pemulihan paralel sama-sama mengambil alih sesi.
- get_assessment memeriksa ulang gate content_pass, primary mapping approved, status soal resmi/aktif, dan versi kerangka terverifikasi sebelum soal dikirim.
- Payload soal yang dikirim ke browser dibentuk terpisah dari answer_key; kunci jawaban tetap di tabel server-side.
- Autosave hanya menyimpan payload jawaban, tidak memberi skor. Submit melakukan validasi bentuk jawaban dan penilaian dalam satu transaksi SQL; pengiriman ulang pada sesi submitted mengembalikan hasil yang sudah tersimpan.
- Pemanggilan hasil dibatasi oleh token sesi, ID asesmen, identitas murid, dan sekolah yang sama. Sekolah nonaktif ditolak pada permintaan sesi berikutnya.

**Kesimpulan review statis:** tidak ditemukan jalur langsung yang mengirim kunci jawaban ke browser atau membolehkan token satu sesi membaca hasil sesi murid lain pada jalur yang ditinjau. Ini bukan pengganti penetration test atau pengujian browser nyata.

**Hardening pembuatan sesi — diimplementasikan pada branch V1.1:**
- Ditambahkan RPC `tka_v1_1_create_student_assessment` dengan `SECURITY INVOKER`, `search_path = pg_catalog`, dan hak eksekusi hanya untuk `service_role`.
- RPC membuat satu baris sesi, seluruh baris item, serta event `session_started` dalam satu transaksi PostgreSQL. Kegagalan validasi, foreign key, atau constraint pada item membatalkan seluruh transaksi sehingga tidak meninggalkan sesi `in_progress` yatim.
- Edge Function kini memanggil RPC tersebut; operasi insert sesi, insert item, dan cleanup kompensasi terpisah telah dihapus dari jalur pembuatan.
- Tes SQL disposable ditambah untuk memeriksa pembuatan berhasil, event awal tercatat, dan kegagalan foreign key item me-rollback sesi serta event.

**Status verifikasi:** fixture tes SQL telah diselaraskan dengan batas satu sesi aktif per murid/mapel; blok pengujian rollback memakai dollar-quote PostgreSQL yang valid. Mock Edge Function juga mengenali RPC baru, dan tes konflik sesi memastikan RPC tidak dipanggil untuk sesi kedua. Workflow CI untuk head terbaru sedang berjalan; hasil PostgreSQL 17 dan seluruh CI belum terkonfirmasi. Lingkungan lokal belum memiliki Supabase CLI/Docker. SQL tetap berupa draft; belum dibuat migration resmi dan belum diterapkan ke database mana pun.

Tidak ada perubahan pada V1, `main`, feature flag, database aktif, atau deployment.

## Pembaruan setelah audit — 6 Desember 2026

Bagian ini mengungguli temuan historis di atas yang menyebut skema persistensi masih berupa draft:

- Migration resmi V1.1 kini tersedia pada `supabase/migrations/20261206170000_pandu_tka_v1_1_student_diagnostic_persistence.sql`.
- Workflow CI memasukkan migration tersebut ke tes transaksi PostgreSQL disposable untuk pembuatan sesi, autosave, resume, penilaian server-side, submit transaksional, idempotensi, dan rollback. Ini bukan penerapan pada Supabase hosted.
- Portal V1.1 terpisah dan Edge Function sudah menangani start, pengambilan soal, autosave, submit, serta hasil tersimpan. Integrasi login murid kini mengikat `start_assessment` ke digest token aktif pada `student_auth_sessions`, dengan pemeriksaan pencabutan, masa berlaku, dan kecocokan student ID.
- CI run [47645344456](https://github.com/psptskasaofficials/panduin/actions/runs/47645344456) pada commit `ab68602c8668b466318e0f4a5484296f72f07f5f` selesai success; tes endpoint autentikasi 12/12 lulus.

### Status yang belum berubah

1. Migration belum diterapkan pada project Supabase V1.1 hosted. Rantai migration lengkap masih perlu diuji pada baseline disposable yang bersih.
2. Project V1.1 harus memiliki baseline autentikasi dan data yang kompatibel: `student_auth_sessions`, tabel `students`/`schools`, RPC login murid, dan verifikasi token ujian. Jika tidak tersedia, endpoint menolak permintaan.
3. Snapshot audit mapping terbaru tetap mencatat 0 primary mapping approved; akibatnya tidak ada soal yang memenuhi predicate diagnosis. Tidak boleh melonggarkan gate atau mengarang bukti.
4. Browser E2E login → token ujian → start → delivery → autosave/resume → submit → laporan belum dijalankan pada environment V1.1 terisolasi.
5. UI/server diagnostic flags tetap OFF; tidak ada deployment atau perubahan RPC V1.

**Kesimpulan:** integrasi kode dan tes otomatis sudah lebih lengkap, tetapi belum siap diaktifkan atau dipakai sebagai demo murid sampai baseline database V1.1, mapping eligible, dan browser E2E tersedia.
