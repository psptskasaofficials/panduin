# Batas Pengembangan PANDU TKA V1.1

Status dokumen: **pagar ruang lingkup pengembangan**  
Tanggal: 8 Desember 2026  
Branch kerja: `feat/pandu-tka-v1-1`

## 1. Tujuan V1.1

V1.1 berfokus pada penyelesaian alur diagnosis TKA yang akurat, aman, dapat diuji, dan dapat dipertanggungjawabkan. V1.1 bukan pembangunan ulang seluruh PANDU dan bukan tempat memasukkan fitur yang tidak diperlukan untuk kesiapan diagnosis.

Semua perubahan harus mendukung setidaknya satu tujuan berikut:
- ketepatan pemilihan soal, stimulus, kunci, pembahasan, dan kompetensi;
- keamanan identitas, sesi, token, jawaban, dan hasil diagnosis;
- keandalan alur mulai, penyajian soal, autosave, resume, submit, penilaian server-side, dan laporan;
- kesiapan operasional serta pengujian V1.1.

## 2. Cakupan jenjang dan mata pelajaran

| Jenjang/mapel | Batas pekerjaan V1.1 |
|---|---|
| SD — Bahasa Indonesia | Pengembangan, audit, dan pengujian diagnosis |
| SD — Matematika | Pengembangan, audit, dan pengujian diagnosis |
| SMP — Bahasa Indonesia | Pengembangan, audit, dan pengujian diagnosis |
| SMP — Matematika | Pengembangan, audit, dan pengujian diagnosis |
| SMA/SMK — Bahasa Inggris | Audit bank soal, framework resmi, dan kandidat mapping; aktivasi diagnosis ditahan sampai framework, mapping, konten, API, UI, dan tes terintegrasi dinyatakan siap |

Pencantuman SMA/SMK Bahasa Inggris dalam agenda audit tidak berarti jalur diagnosisnya sudah didukung. Runtime V1.1 saat ini dibatasi pada SD/SMP dan Bahasa Indonesia/Matematika. Perluasan runtime memerlukan perubahan dan audit tersendiri sebelum dapat diaktifkan.

## 3. Aturan mapping dan konten

- Status default setiap mapping baru atau hasil audit adalah `proposed`.
- Analisis berbantuan AI hanya menghasilkan rekomendasi/temuan; tidak memiliki kewenangan menyetujui mapping.
- Tidak ada auto-approval, auto-release, atau perubahan massal ke status `approved` maupun `content_pass`.
- Persetujuan mapping dilakukan oleh peran manusia yang berwenang melalui alur administrasi dan harus dapat diaudit.
- Soal hanya dapat masuk paket diagnosis jika seluruh release predicate server-side terpenuhi: soal aktif/resmi dan berada di bank bersama, mapping primary berstatus approved, node kompetensi sesuai framework terverifikasi, serta release gate berstatus `content_pass`.
- Stimulus yang hilang/tidak terbaca, kunci yang tidak dapat diverifikasi, atau ketidaksesuaian framework harus ditahan untuk pemeriksaan; jangan menebak mapping.
- Status `proposed` bukan status rilis dan tidak boleh diperlakukan sebagai kelayakan diagnosis.

## 4. Pekerjaan yang termasuk

1. Perbaikan dan pengujian portal diagnosis V1.1 serta integrasi API/Edge Function.
2. Penguatan autentikasi, otorisasi, token sesi, kepemilikan asesmen/hasil, dan pembatasan akses data.
3. Keandalan pembuatan paket, penyajian soal, autosave, resume, submit transaksional, penilaian server-side, dan laporan.
4. Audit bank soal dan stimulus untuk cakupan yang ditetapkan.
5. Audit framework dan mapping terhadap dokumen resmi yang dapat ditelusuri.
6. Perbaikan test unit, integrasi, endpoint, migrasi pada database disposable, dan browser E2E pada environment V1.1 terisolasi.
7. Dokumentasi temuan, blocker, prosedur pengujian, dan kesiapan rilis.

## 5. Pekerjaan di luar cakupan V1.1

Pekerjaan berikut dicatat sebagai kandidat versi berikutnya kecuali terbukti sebagai blocker langsung untuk keamanan atau ketepatan diagnosis:
- pembangunan ulang besar UI/UX yang tidak menghambat alur diagnosis;
- aplikasi mobile khusus;
- pembelajaran adaptif/rekomendasi belajar kompleks;
- generator bank soal atau ekspansi bank soal skala besar;
- integrasi pihak ketiga yang tidak diperlukan untuk alur diagnosis;
- fitur administrasi umum yang tidak berkaitan dengan review mapping/konten atau laporan diagnosis;
- perubahan arsitektur besar tanpa hubungan langsung dengan temuan V1.1.

## 6. Pagar teknis dan operasional

Boleh dikerjakan di branch fitur:
- perubahan kode V1.1, test, dokumentasi, dan workflow CI;
- penambahan/perbaikan file migrasi untuk ditinjau dan diuji pada PostgreSQL disposable;
- perbaikan kontrak API dan validasi yang tetap berada dalam batas V1.1.

Tidak dilakukan tanpa persetujuan eksplisit:
- perubahan database V1 produksi atau data siswa nyata;
- penerapan migrasi ke Supabase hosted;
- deploy Edge Function atau aplikasi;
- pengaktifan feature flag untuk siswa;
- persetujuan mapping, perubahan status konten massal, atau pelepasan soal;
- merge PR #11, perubahan `main`, atau perubahan domain produksi.

Seluruh pengujian E2E harus menggunakan environment terisolasi dan akun/fixture sintetis. CI pada database disposable tidak membuktikan bahwa Supabase hosted telah siap. Build hijau juga bukan bukti browser E2E atau kesiapan produksi.

## 7. Kriteria penyelesaian V1.1

V1.1 baru dapat direkomendasikan untuk rilis setelah seluruh kriteria relevan terpenuhi dan bukti dicatat:
- CI wajib lulus pada head branch terbaru;
- autentikasi, otorisasi, token, dan isolasi data telah diuji;
- soal yang dirilis lolos audit konten dan stimulus;
- mapping yang dirilis telah disetujui manusia berwenang dan sesuai framework resmi;
- alur mulai, delivery, autosave, resume, submit, penilaian server-side, dan laporan berhasil;
- browser E2E berhasil pada environment terisolasi dengan data sintetis;
- temuan keamanan dan blocker kritis ditutup atau secara eksplisit diterima oleh pemilik produk;
- dokumentasi hasil uji, batasan, dan prosedur rilis tersedia.

## 8. Aturan pengendalian perubahan

Setiap usulan pekerjaan baru harus menjawab:
1. Apakah pekerjaan ini diperlukan untuk membuat diagnosis V1.1 benar, aman, dan dapat digunakan?
2. Apakah pekerjaan ini menutup temuan audit atau persyaratan yang telah ditetapkan?
3. Dapatkah pekerjaan dilakukan tanpa mengganggu V1 produksi?

Jika tidak, usulan dicatat untuk versi berikutnya. Jika ada kebutuhan mendesak di luar cakupan karena risiko keamanan atau integritas data, pekerjaan dihentikan pada tahap analisis dan dimintakan persetujuan sebelum implementasi.

## 9. Status awal saat dokumen ditetapkan

- PR #11 tetap draft dan belum digabung.
- Feature flag diagnosis tetap nonaktif untuk pengguna.
- Mapping tidak disetujui otomatis; kandidat tetap `proposed`.
- SMA/SMK Bahasa Inggris berada pada jalur audit/persiapan, bukan jalur diagnosis aktif.
- Browser E2E tetap menunggu environment terisolasi dan fixture sintetis yang memenuhi seluruh release predicate.
- Tidak ada migrasi hosted, deployment, perubahan database V1 produksi, atau perubahan `main` yang diotorisasi oleh dokumen ini.
