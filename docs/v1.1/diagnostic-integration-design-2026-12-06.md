# Desain integrasi diagnosis V1.1 — 6 Desember 2026

## Pembaruan integrasi — 6 Desember 2026

Bagian ini adalah status terkini dan mengungguli snapshot desain historis di bawahnya.

- Jalur UI murid V1.1 sudah dibuat terpisah dari StudentExamPortal; UI hanya muncul bila VITE_PANDU_TKA_V1_1_DIAGNOSTIC_UI=true.
- Token login murid disimpan dalam state memori aplikasi, tidak dimasukkan ke localStorage, URL, atau payload log.
- Edge Function pandu-tka-v1-1-assessment memiliki action start_assessment, get_assessment, submit_assessment, get_result, dan get_latest_result. Murid dapat membuka kembali hasil terakhir yang tersimpan; query dibatasi pada student ID dan school ID hasil validasi token. Endpoint tetap menolak seluruh permintaan kecuali PANDU_TKA_V1_1_DIAGNOSTIC_ENABLED=true.
- Bentuk jawaban sudah disejajarkan dengan skema bank soal: pg_tunggal memakai indeks angka, pgk_mcma memakai array indeks angka yang dikanonisasi, dan pgk_kategori memakai array boolean. Jawaban kategori yang belum lengkap dikirim sebagai kosong dan tidak dihitung sebagai bukti.
- Server hanya menyertakan soal dengan tipe jawaban yang didukung, opsi valid, dan kunci yang lolos validasi tipe/rentang. Kunci jawaban tidak dikirim ke browser. Sebelum payload soal dikirim, Edge Function memeriksa ulang gate, mapping primary, framework, status aktif, status soal resmi, dan kepemilikan bank bersama; sesi dibatalkan bila kelayakan berubah.
- Hasil tetap dihitung dan disimpan di server melalui fungsi SQL transaksional. Fungsi submit juga memvalidasi bentuk JSON sesuai tipe kunci; payload malformed atau kategori yang belum lengkap tidak disimpan sebagai bukti. Saat agregasi, soal harus tetap aktif, resmi, dan berasal dari bank bersama. Laporan UI menerima payload hasil server saja.
- Tes Deno baru mencakup normalisasi jawaban dan kunci untuk ketiga tipe soal. Tes PostgreSQL disposable mencakup ketiga tipe jawaban, jawaban kosong, hasil tunggal, dan idempotensi submit ulang.
- CI run 47606845131 pada commit 97ed07e249ae2a47445248e9305b004491ea2d84 selesai SUCCESS: TypeScript/build, lint, Edge Function type-check, unit tests, dan seluruh tes SQL disposable lulus.
- Untuk diagnosis, 228 primary mapping yang memenuhi batas persetujuan sementara telah di-approve; 164 tetap proposed dan 2 rejected. Soal yang ditahan gate visual/source/safety tetap dikecualikan. Persetujuan sementara ini tidak mengaktifkan ujian murid.
- Skema SQL V1.1 masih draft dan belum diterapkan ke Supabase aktif. Belum ada E2E runtime terhadap lingkungan V1.1 khusus. Feature flag tetap OFF, generator tetap nonaktif, PR #11 tetap Draft/unmerged, dan tidak ada deployment.

**Batas klaim validasi:** CI membuktikan build, type-check, aturan normalisasi, dan transaksi SQL pada database disposable. CI belum membuktikan seluruh alur login → start → delivery → submit → report pada Supabase terisolasi yang sudah dikonfigurasi. Pengujian runtime tersebut tetap menjadi gerbang sebelum aktivasi.

---


## Status validasi awal

- CI run `47594455586` pada head `ca07c561334fa07dc4cc91c177588974b438d94b` selesai **success**: build/type-check, lint, Edge Function type-check, scope/generator checks, unit diagnosis, dan migrasi PostgreSQL terkait seluruh lulus.
- PR #11 tetap Draft, belum merge. Tidak ada deployment.
- Snapshot Supabase: 233 `content_pass`, 57 `hold_visual`, 10 `hold_source`, 4 `hold_safety` (304 total).
- Primary mapping aktif SD/SMP BI/Matematika: 298 `proposed`, 2 `rejected`, 0 `approved`.
- Framework SD/SMP terverifikasi. Namun belum ada satu pun soal yang memenuhi predicate rilis karena tidak ada primary mapping approved.
- Inventaris tabel menemukan tabel historis `assessment_sessions` dan `diagnostic_sessions`, tetapi tidak ditemukan tabel persistensi diagnosis V1.1 yang terisolasi. Tabel tersebut tidak boleh dipakai ulang untuk menyimpan diagnosis V1.1 karena berisiko mencampur riwayat V1.
- Edge Function `panduin-api` saat ini mengautentikasi sesi kurator untuk tindakan V1.1. Itu bukan autentikasi murid; endpoint diagnosis murid tidak boleh memakai jalur otorisasi kurator.

## Prinsip desain yang wajib

1. Jalur V1.1 harus terpisah dari `StudentExamPortal` dan RPC V1. Jangan mengubah `buildCognitiveAnalysis`, RPC lama, `assessment_sessions`, atau `diagnostic_sessions`.
2. Diagnosis hanya boleh memproses soal aktif SD/SMP Bahasa Indonesia/Matematika dengan gate `content_pass`, primary mapping `approved`, dan framework `verified`.
3. Soal yang belum memenuhi seluruh syarat dikeluarkan dari paket ujian V1.1; tidak ada fallback ke label kompetensi teks, mapping `proposed`, atau riwayat drill/ujian lama.
4. Paket soal harus membawa ID soal dan ID node kompetensi kanonis dari server. Klien tidak boleh menentukan status gate, mapping, kunci, atau hasil benar/salah.
5. Pengumpulan jawaban harus memvalidasi sesi murid, kepemilikan sesi, waktu/masa berlaku, daftar soal yang memang diberikan, bentuk jawaban, dan duplikasi submit di server.
6. Jawaban kosong/tidak valid tidak dihitung sebagai salah. Satu question ID hanya menyumbang satu bukti per sesi.
7. Diagnosis per kompetensi harus menerapkan ambang bukti minimum; bila bukti belum cukup, hasilnya `insufficient_evidence`, bukan kelemahan.
8. Hasil dan respons V1.1 disimpan pada tabel baru dengan RLS + FORCE RLS, akses klien langsung dicabut, dan akses server dibatasi. Audit perubahan hasil harus append-only.
9. Feature flag diagnosis V1.1 harus tetap OFF sampai seluruh tes keamanan, integrasi, dan bukti soal eligible tersedia.

## Arsitektur implementasi yang disarankan

### A. Persistensi baru (belum dibuat)

- `tka_v1_1_student_assessment_sessions`: pemilik murid, jenjang, mapel, jadwal/cycle referensi bila relevan, status sesi, waktu mulai/selesai, token/session digest, dan metadata versi.
- `tka_v1_1_student_assessment_items`: snapshot daftar soal sesi, urutan, question ID, canonical competency node ID, framework version ID, serta fingerprint status gate/mapping saat paket dibuat. Jangan simpan kunci di payload yang dikirim ke klien.
- `tka_v1_1_student_responses`: satu baris per sesi+soal, jawaban mentah tervalidasi, status valid/blank, correctness yang dihitung server, waktu jawab, dan constraint unik.
- `tka_v1_1_diagnostic_results`: agregat per sesi+node, jumlah bukti valid, jumlah benar, persentase, status kecukupan bukti, serta rekomendasi.
- `tka_v1_1_diagnostic_events`: log append-only untuk transisi sesi dan proses diagnosis.

Nama dan kolom final harus mengikuti audit skema/indeks dan kebijakan retensi sebelum migration dibuat.

### B. API terisolasi

- Endpoint/action untuk memulai sesi harus memvalidasi sesi murid melalui mekanisme autentikasi murid yang sudah ada dan diverifikasi; jangan menganggap token kurator atau identitas NISN saja cukup.
- Server membentuk paket hanya dari predicate rilis V1.1. Jika jumlah soal eligible tidak cukup, tolak pembuatan sesi dengan status konflik/layanan belum siap; jangan menyisipkan soal V1.
- Endpoint submit menerima session ID dan jawaban saja. Server mengambil snapshot item sesi, memeriksa kepemilikan/masa berlaku/idempotensi, lalu menghitung correctness menggunakan kunci server.
- Endpoint hasil hanya membaca hasil sesi milik murid yang terautentikasi. Akses guru/wali harus mengikuti otorisasi terpisah yang sudah diverifikasi, bukan membuka hasil melalui ID yang ditebak.

### C. Diagnostik dan rekomendasi

- Gunakan `buildV11Diagnostic` setelah evidence dibentuk server-side dari item sesi dan respons tervalidasi.
- Group hanya berdasarkan `competencyNodeId`, bukan label teks.
- Terapkan deduplikasi per question ID dan ambang bukti minimum per kompetensi.
- Ambang klasifikasi saat ini adalah heuristik produk dan harus diberi label internal/provisional; bukan cut score resmi Pusmendik.
- Rekomendasi belajar harus ditautkan ke node kompetensi resmi dan materi yang telah ditinjau; jika belum ada materi tervalidasi, tampilkan instruksi pengumpulan bukti/latihan umum yang tidak mengklaim diagnosis pasti.

## Gerbang sebelum coding integrasi

1. Petakan mekanisme autentikasi murid yang aktif pada jalur aplikasi dan Edge Function, termasuk validasi token server-side dan relasi ke student ID.
2. Verifikasi apakah jadwal ujian dan daftar soal yang diberikan dapat diikat ke sesi V1.1 tanpa mengubah RPC V1.
3. Buat migration baru melalui workflow Supabase yang berlaku, lalu uji RLS, FORCE RLS, grants, constraints, dan idempotensi pada PostgreSQL disposable.
4. Tambahkan API dengan flag OFF, uji 401/403/409, akses lintas murid, replay submit, blank/invalid answers, duplicate item, serta paket tanpa soal eligible.
5. Tambahkan browser E2E untuk alur V1.1 terisolasi; jalur V1 harus lulus regresi tanpa perubahan.
6. Flag diagnosis tetap OFF dan paket soal tetap kosong sampai ada mapping approved melalui adjudikasi independen.

## Keputusan saat ini

Belum ada perubahan kode atau skema diagnosis murid dalam tahap desain ini. Implementasi langsung ditahan sampai mekanisme autentikasi murid dan kontrak sesi yang benar dapat dibuktikan. Ini mencegah endpoint baru tanpa otorisasi yang tepat dan mencegah pencampuran data V1/V1.1.


## Keputusan alur approval mapping yang disederhanakan — 6 Desember 2026

Atas arahan pemilik proyek, mekanisme dua reviewer/adjudikator independen tidak digunakan. Persetujuan akhir cukup oleh Admin Dinas (role staf `super_admin`) melalui tab `Approve Mapping V1.1`.

- Admin melihat rekomendasi mapping, soal, opsi, stimulus, alasan, bukti, dan versi kerangka.
- Tombol hanya memuat primary mapping `proposed` yang soal aktif SD/SMP BI/Matematika-nya `content_pass`, serta node berasal dari kerangka `verified` yang cocok.
- Admin memilih Approve atau Tolak. Catatan tambahan opsional; keputusan tetap tercatat dengan identitas `staff_id` Admin dan timestamp.
- Edge Function memvalidasi sesi staf aktif dan role `super_admin`; browser tidak dapat mengubah mapping langsung.
- Migration guard tambahan akan menolak approval yang tidak berasal dari akun Admin aktif atau yang melanggar gerbang konten/kerangka.
- Keputusan Admin tidak otomatis meluluskan soal: gate konten dan mapping approved tetap dua gerbang terpisah.

Persetujuan mapping dilakukan Admin melalui alur ini; tidak perlu adjudikator kedua. Diagnosis V1.1 tetap OFF sampai ada soal yang lolos predicate rilis, autentikasi murid dan persistensi terisolasi selesai, serta pengujian E2E lulus.


## Penyempurnaan laporan: indikasi kompetensi — 6 Desember 2026

Label `insufficient_evidence` tetap dipakai sebagai status kecukupan data internal, tetapi tidak lagi menjadi satu-satunya informasi yang ditampilkan kepada murid. Laporan menampilkan indikasi berdasarkan proporsi jawaban benar yang tersedia, disertai jumlah bukti, tingkat keyakinan, dan penanda bahwa hasil masih sementara.

### Label yang ditampilkan

- **Indikasi penguasaan**: jawaban benar >= 80%.
- **Indikasi mulai berkembang**: jawaban benar 60% sampai kurang dari 80%.
- **Indikasi perlu penguatan**: jawaban benar kurang dari 60%.
- **Belum ada indikasi yang cukup**: belum ada jawaban valid yang dapat dipakai sebagai bukti.

Persentase tersebut merupakan heuristik produk awal, bukan standar kelulusan atau cut score resmi Pusmendik. Label tidak boleh disamakan dengan diagnosis psikometrik final.

### Tingkat keyakinan

- 1–2 jawaban valid: **Rendah**, hasil ditandai *indikasi awal*.
- 3–4 jawaban valid: **Sedang**.
- 5 atau lebih jawaban valid: **Relatif lebih kuat**.

Tingkat keyakinan ini hanya menggambarkan banyaknya bukti, bukan validitas psikometrik instrumen. Sistem harus tetap mendorong pengumpulan bukti yang lebih beragam.

### Perilaku sistem

- Status internal `insufficient_evidence` tetap dipertahankan bila jumlah bukti di bawah ambang minimum.
- Indikasi awal tetap ditampilkan selama ada setidaknya satu jawaban valid.
- Rekomendasi untuk indikasi penguasaan adalah mempertahankan dan memperluas variasi latihan; untuk indikasi mulai berkembang adalah penguatan bertahap; untuk indikasi perlu penguatan adalah latihan terarah.
- Semua hasil awal diberi catatan bahwa indikasi dapat berubah setelah bukti belajar bertambah.
- Jika tidak ada bukti valid, jangan tampilkan persentase 0% seolah-olah murid menjawab semua soal salah. Tampilkan bahwa belum ada indikasi yang cukup.
- Soal yang held, mapping belum approved, framework belum verified, respons kosong, atau respons tidak valid tetap tidak boleh menjadi bukti.

Implementasi awal pada `src/lib/v1_1DiagnosticAnalysis.mjs` menambahkan `tendencyStatus`, `tendencyLabel`, `confidence`, `confidenceLabel`, `isPreliminary`, `interpretationNote`, dan rekomendasi yang selaras. Unit test mencakup indikasi penguasaan/perlu penguatan dengan bukti terbatas, serta pemisahan status kecukupan bukti dari indikasi.


## Komponen laporan indikasi kompetensi V1.1

Komponen presentasi khusus V1.1 ditambahkan pada `src/components/V11CompetencyTendencyReport.tsx`. Komponen menerima keluaran diagnosis V1.1 yang sudah divalidasi server dan menampilkan:
- label indikasi kompetensi;
- jumlah jawaban benar dibandingkan jumlah jawaban valid;
- persentase ketepatan dan tingkat keyakinan;
- penanda indikasi awal bila bukti belum mencapai ambang minimum;
- rekomendasi belajar dan catatan interpretasi;
- keadaan kosong yang menyatakan belum ada indikasi yang cukup, tanpa membuat nilai 0% palsu.

Komponen ini sengaja belum dipasang pada laporan V1 atau dashboard yang sudah berjalan. Integrasi baru dilakukan setelah endpoint dan persistensi V1.1 tersedia serta otorisasi per peran dapat dibuktikan. Batas akses yang harus dipenuhi:
- murid hanya membaca hasil miliknya sendiri;
- guru hanya membaca murid pada kelas/sekolah yang menjadi kewenangannya;
- kepala sekolah hanya membaca agregat dan detail dalam sekolahnya;
- Pengawas (Korwil) hanya membaca sekolah binaan yang ditetapkan;
- Admin PANDU TKA mengikuti hak akses administrasi platform.

Jangan mengirim `student_id`, `school_id`, atau cakupan wilayah dari browser sebagai bukti otorisasi. Server harus menentukan identitas dan cakupan berdasarkan sesi serta relasi kewenangan yang tervalidasi. Komponen UI bukan pengganti kontrol akses server.

## Endpoint asesmen V1.1 — fondasi pengiriman soal

Ditambahkan Edge Function terpisah `pandu-tka-v1-1-assessment` untuk memulai dan mengambil kembali sesi asesmen V1.1. Endpoint ini:

- Memeriksa token opaque murid melalui `student_session_student_id` di server; identitas murid tidak diterima dari body sebagai otorisasi.
- Memverifikasi status sekolah dan membatasi jenjang SD/SMP serta mapel Bahasa Indonesia/Matematika.
- Mengambil soal hanya dari primary mapping berstatus `approved`, node `subkompetensi`/`subelemen`, framework `verified` yang cocok, release gate `content_pass`, dan bank resmi bersama yang aktif.
- Menolak kondisi versi framework terverifikasi ganda agar satu sesi tidak mencampur versi kerangka.
- Menyimpan snapshot butir dan kunci jawaban hanya di tabel server-side V1.1; respons browser tidak memuat kunci.
- Menetapkan masa sesi 60 menit, menolak sesi terbuka ganda, dan membatasi pengiriman maksimal 20 butir.
- Menggunakan feature flag `PANDU_TKA_V1_1_DIAGNOSTIC_ENABLED`; default tanpa konfigurasi adalah nonaktif.

Batas tahap ini: endpoint baru menyediakan `start_assessment` dan `get_assessment`. Submit jawaban, penilaian server, pencegahan submit ganda secara transaksional, dan pembentukan hasil diagnosis belum diimplementasikan. Fitur tetap nonaktif sampai migrasi skema diterapkan dan tes integrasi keamanan lulus. File SQL skema tetap draft dan tidak diterapkan ke Supabase aktif.

## Submit transaksional dan hasil diagnosis server-side

Ditambahkan fungsi SQL draft `tka_v1_1_submit_student_assessment(uuid, uuid, jsonb)` dengan `SECURITY INVOKER`, yang hanya diberi hak eksekusi untuk `service_role`. Fungsi mengunci baris sesi dengan `FOR UPDATE`, memvalidasi kepemilikan dan status sesi, memeriksa bahwa setiap item berasal dari paket asesmen yang sama, menolak item duplikat dan payload jawaban tidak valid, serta menghitung benar/salah dengan membandingkan jawaban terhadap kunci yang tersimpan di server.

Perilaku penting:
- Jawaban kosong tidak dihitung sebagai salah dan tidak masuk bukti.
- Jawaban yang dikirim tidak boleh membawa flag benar/salah atau identitas kompetensi.
- Kunci jawaban tidak dikembalikan ke klien.
- Submit bersamaan diserialisasi oleh row lock; submit ulang setelah status `submitted` mengembalikan hasil yang sama tanpa membuat hasil kedua.
- Status gate, mapping primary, node kompetensi, dan framework diverifikasi ulang pada saat pembentukan hasil; bukti yang tidak lagi memenuhi syarat dikeluarkan.
- Hasil dihitung per ID node kompetensi resmi dengan ambang minimum tiga jawaban; indikasi awal dan confidence mengikuti aturan di modul diagnosis V1.1.
- Respons, status sesi, hasil diagnosis, dan event audit disimpan dalam satu transaksi database.

Edge Function `pandu-tka-v1-1-assessment` kini memiliki action `submit_assessment` dan `get_result`. Keduanya memvalidasi token murid di server dan hanya mengizinkan hasil milik murid/sekolah yang sedang terautentikasi. Submit memanggil fungsi SQL transaksional; browser tidak pernah menjadi sumber kebenaran penilaian.

Tes PostgreSQL disposable ditambahkan pada `tests/sql/v1_1_transactional_submit_test.sql` untuk memeriksa penilaian server, jawaban kosong, pembuatan satu hasil, dan idempotensi submit ulang. Workflow V1.1 diperluas agar menjalankan tes tersebut dan melakukan type-check Edge Function V1.1.

**Batas validasi:** tes disposable belum boleh dianggap lulus sebelum workflow pada commit terbaru selesai. Skema SQL masih draft, belum diterapkan ke database Supabase mana pun. Feature flag tetap OFF; tidak ada perubahan V1 atau deployment produksi.


## Update implementasi endpoint dan pengujian batas akses — 2026-12-06

- Handler pandu-tka-v1-1-assessment diekspor melalui factory agar dapat diuji tanpa koneksi ke Supabase aktif; deployment entrypoint tetap hanya berjalan saat file dieksekusi langsung.
- Ditambahkan tes Deno untuk memastikan endpoint tetap OFF tanpa feature flag, token murid malformed ditolak sebelum koneksi database, dan pengambilan hasil selalu difilter dengan student ID serta school ID yang berasal dari validasi token server-side. Parameter identitas yang dikirim browser diabaikan.
- Workflow CI menjalankan tes tersebut. Run 47607760507 pada commit 6bbe6da2e2125c54bdf2f0844885f2d70e517227 selesai SUCCESS, termasuk build, lint, Deno type-check, tes endpoint, dan seluruh tes SQL disposable.
- Pemeriksaan daftar branch Supabase menunjukkan belum ada branch khusus V1.1. Karena itu, uji runtime end-to-end terhadap database nyata belum dilakukan dan migration draft tidak diterapkan.
- Feature flag tetap OFF; tidak ada deployment, perubahan database aktif, perubahan V1, atau merge PR.


## Update ketentuan login, tes bertoken, dan pemulihan jawaban — 2026-12-06

- Login murid tidak lagi melakukan pemanggilan ulang RPC pada setiap page refresh. Profil yang sudah diperoleh dipulihkan dari cache browser; mekanisme penyimpanan kredensial yang sudah ada tidak diubah dalam tahap ini.
- Login hanya berhasil jika sekolah murid ditemukan dan `schools.is_active` bernilai tepat `true`. Nilai `false` maupun `NULL` harus menolak login.
- Draft pengganti wrapper `student_login_and_profile` ada di `docs/v1.1/student-login-no-token-and-school-active-draft.sql`. Login biasa tidak menerbitkan token sesi murid.
- Sesi/token V1.1 dibuat ketika murid memulai tes bertoken: Edge Function memverifikasi NISN + token ujian melalui RPC yang ada, memeriksa sekolah aktif secara ketat, lalu menerbitkan token acak khusus asesmen. Database hanya menyimpan hash token; token itu terikat ke satu sesi asesmen, bukan sesi login.
- Jika browser ditutup atau koneksi terputus, murid dapat masuk kembali, memasukkan token ujian yang sama, lalu server mengembalikan sesi terbuka yang sama dan menerbitkan ulang token sesi tes. Sesi yang sudah dikirim tidak dibuat ulang; hasil tersimpan dibuka kembali.
- Jawaban disimpan otomatis melalui RPC server setelah perubahan jawaban (debounce 650 ms). Draft disimpan tanpa penilaian (`is_correct = NULL`). Saat asesmen dibuka kembali, Edge Function mengirimkan jawaban tersimpan untuk dipulihkan ke antarmuka. Penilaian hanya dilakukan secara transaksional saat submit akhir.
- Perubahan terkait: `src/App.tsx`, `src/components/V11StudentDiagnosticPortal.tsx`, `supabase/functions/pandu-tka-v1-1-assessment/index.ts`, `docs/v1.1/student-diagnostic-persistence-schema-draft.sql`, dan tes SQL/Deno terkait.
- Semua perubahan masih berada di branch pengembangan. Draft SQL belum diterapkan ke Supabase aktif; feature flag tetap OFF; PR #11 tetap Draft dan belum merge. Runtime E2E masih menunggu lingkungan Supabase V1.1 yang terisolasi.


## Validasi lanjutan untuk ketentuan login dan pemulihan jawaban

- CI run 47609623700 pada commit 8f7dbfe56eee7d620682828e217fed338ca60169 selesai **SUCCESS**. Build, lint, Deno type-check, tes endpoint, tes autosave/submit SQL disposable, dan tes login sekolah aktif tanpa token login lulus.
- Tes SQL memverifikasi jawaban draft tersimpan tanpa dihitung sebagai benar/salah, dapat diperbarui, lalu dinilai oleh transaksi submit; jawaban kosong tidak masuk ke bukti diagnosis.
- Tes Edge Function memverifikasi token ujian di server, sekolah nonaktif ditolak, sesi tes dapat dilanjutkan dengan token ujian yang sama, dan operasi penyimpanan/pengambilan hasil terikat ke sesi tes yang tepat.
- Belum ada branch Supabase khusus V1.1. Karena itu perubahan fungsi login dan skema sesi tes tetap berupa draft dan belum diterapkan ke database aktif. Tidak ada deployment atau perubahan V1/produksi. PR #11 tetap Draft dan belum merge.

## Addendum pengikatan autentikasi murid — 6 Desember 2026

Implementasi terbaru mengikat `start_assessment` ke sesi login murid yang diterbitkan `student_login_and_profile`. Token login disimpan di memori aplikasi, bukan localStorage; profil lama yang dipulihkan meminta token baru melalui login ulang. Edge Function memvalidasi digest token pada `student_auth_sessions`, memeriksa masa berlaku/pencabutan, lalu mencocokkan student ID hasil validasi dengan NISN dan token ujian. Portal V1.1 mengirim token login hanya saat memulai asesmen.

Token sesi asesmen tetap digunakan untuk seluruh aksi lanjutan. Tidak ada perubahan pada alur ujian V1. Feature flag diagnosis tetap OFF. Integrasi runtime masih memerlukan project V1.1 terisolasi yang memiliki skema autentikasi dasar dan pengujian browser end-to-end; belum ada deployment atau migrasi hosted.
