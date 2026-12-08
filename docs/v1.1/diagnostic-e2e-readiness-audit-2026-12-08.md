# Audit kesiapan diagnosis end-to-end V1.1 — 8 Desember 2026

## Ringkasan keputusan

**Status: BLOCKED untuk browser E2E dan penggunaan murid; siap dilanjutkan pada pengujian otomatis terisolasi.**

Jalur diagnosis V1.1 telah memiliki portal murid khusus, Edge Function khusus, token sesi asesmen, autosave/resume, submit server-side, dan laporan hasil. Jalur ini tidak memakai `StudentExamPortal` untuk penilaian V1 dan tidak melakukan scoring di browser.

Audit ini tidak mengaktifkan feature flag, tidak mengubah RPC V1, tidak mengubah data bank soal/mapping, tidak menjalankan migrasi hosted, dan tidak melakukan deployment.

## Temuan kode

1. `V11StudentDiagnosticPortal` mengirim jawaban ke `pandu-tka-v1-1-assessment`; hasil dibaca kembali dari server setelah submit.
2. Edge Function memvalidasi token login murid, kecocokan NISN dan student ID, status sekolah, token ujian, serta token khusus asesmen.
3. Saat paket dibuat, server mensyaratkan primary mapping `approved`, framework `verified`, release gate `content_pass`, soal aktif/resmi, dan bank bersama.
4. Sebelum soal disajikan, server memeriksa ulang gate, mapping, framework, dan status soal. Jika salah satu syarat berubah, sesi dibatalkan dan soal tidak dikirim.
5. Autosave tidak memberi skor. Submit dan penghitungan hasil dilakukan melalui RPC transaksional V1.1.
6. Token asesmen hanya disimpan dalam bentuk hash di database. Kunci jawaban berada di server dan tidak menjadi bagian dari payload soal untuk browser.

## Perubahan pengujian pada branch

Ditambahkan tiga skenario ke `tests/deno/v1_1_assessment_endpoint_test.ts`:

- Submit mengikat student ID dan assessment ID ke identitas yang diperoleh dari token sesi; hasil yang dikembalikan berasal dari RPC server.
- Token asesmen tidak dapat mengirim submit untuk assessment ID lain; RPC submit tidak boleh terpanggil.
- Jika tidak ada primary mapping approved, endpoint harus mengembalikan `NO_ELIGIBLE_QUESTIONS` dan tidak boleh membuat sesi asesmen.

Tes ini melengkapi tes endpoint yang sudah ada untuk autentikasi sesi, kepemilikan hasil, pemulihan sesi, konflik sesi, dan penyimpanan jawaban. Tes SQL terpisah mencakup pembuatan sesi atomik, autosave, resume, penilaian server-side, submit transaksional, dan idempotensi.

**Catatan:** perubahan tes baru telah dikomit ke branch. Hasil CI untuk commit tersebut belum tersedia saat laporan ini dibuat; tidak diklaim lulus sebelum GitHub Actions melaporkannya.

## Blocker yang mencegah browser E2E nyata

1. Snapshot audit bank soal SD/SMP mencatat **0 primary mapping approved**. Dengan aturan fail-closed, tidak ada soal yang dapat dipakai untuk paket diagnosis. Mapping tetap `proposed`; tidak boleh disetujui otomatis demi membuat tes berjalan.
2. Target Supabase V1.1 belum memiliki bukti bahwa seluruh migration chain dan baseline autentikasi operasional telah diterapkan serta diverifikasi pada environment terisolasi. CI PostgreSQL disposable bukan bukti bahwa hosted environment siap.
3. Browser E2E login → verifikasi token → mulai tes → delivery soal → autosave → resume → submit → laporan belum dijalankan pada environment V1.1 khusus yang memiliki schema dan data eligible.
4. Browser E2E tidak boleh dijalankan dengan mengaktifkan flag pada project V1 produksi atau menggunakan data siswa nyata.

## Gerbang sebelum browser E2E

- Sediakan environment V1.1 terpisah dengan baseline dan migration chain yang telah diverifikasi pada PostgreSQL 17 disposable.
- Sediakan akun murid sintetis, sekolah aktif sintetis, token ujian sintetis, dan fixture soal yang memenuhi semua release predicate.
- Fixture mapping hanya boleh dipakai di database pengujian terisolasi; jangan mengubah status mapping bank bersama.
- Jalankan browser E2E untuk mulai, delivery, autosave, reload/resume, submit, dan laporan; sertakan tes negatif untuk token kedaluwarsa/dicabut, sekolah nonaktif, ID asesmen palsu, serta perubahan gate sebelum delivery.
- Pertahankan feature flag OFF pada environment pengguna sampai hasil E2E, audit keamanan, dan keputusan aktivasi terpisah selesai.

## Status operasional

- PR #11 tetap Draft dan belum digabung.
- Generator tetap nonaktif.
- Tidak ada mapping yang disetujui.
- Tidak ada perubahan pada `main`, RPC V1, database V1 produksi, Supabase hosted, atau deployment.
- Perubahan pada audit ini dibatasi ke branch `feat/pandu-tka-v1-1`.


## Tambahan pemeriksaan integrasi UI — 8 Desember 2026

Ditambahkan `tests/unit/v1-1-student-diagnostic-integration.test.mjs` dan dimasukkan ke skrip `npm run test:v1.1`. Empat pemeriksaan kontrak memverifikasi:
- UI diagnosis V1.1 hanya dipasang ketika feature flag UI eksplisit aktif, menerima token sesi murid, dan tidak mengganti portal lama secara default.
- Portal memakai token login murid untuk memulai asesmen dan token asesmen untuk membaca, menyimpan, mengirim, serta membuka hasil.
- Payload soal yang dikirim ke browser dibentuk secara eksplisit tanpa kunci jawaban; UI tidak memiliki fungsi penilaian lokal.
- Rute Bahasa Inggris tetap berada di luar jalur diagnosis V1.1 SD/SMP.

Ini adalah **uji kontrak integrasi berbasis source**, bukan browser E2E. Browser E2E tetap menunggu environment V1.1 terisolasi dan fixture soal yang eligible.

Commit tambahan pengujian endpoint dan kontrak UI telah masuk ke branch. CI untuk head setelah penambahan kontrak UI belum terdeteksi pada saat pencatatan; jangan anggap validasi tersebut lulus sebelum workflow pada head terbaru selesai.
