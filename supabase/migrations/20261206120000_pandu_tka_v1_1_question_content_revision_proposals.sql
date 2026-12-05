-- PANDU TKA V1.1 — isolated question-content correction proposals
-- Additive only. Does not update public.question_bank or affect V1.
-- Proposed corrections remain pending curator review and are not served automatically.

begin;

create table if not exists public.tka_question_content_revisions (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.question_bank(id) on delete restrict,
  revision_label text not null,
  field_changes jsonb not null check (jsonb_typeof(field_changes) = 'object'),
  rationale text not null,
  evidence_note text not null,
  review_status text not null default 'proposed'
    check (review_status in ('proposed','in_review','approved','rejected')),
  reviewer_ref text,
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (question_id, revision_label)
);

create index if not exists tka_question_content_revisions_question_idx
  on public.tka_question_content_revisions(question_id, review_status);

alter table public.tka_question_content_revisions enable row level security;
revoke all on table public.tka_question_content_revisions from public, anon, authenticated;
grant all on table public.tka_question_content_revisions to service_role;

comment on table public.tka_question_content_revisions is
  'V1.1 isolated, curator-reviewed proposed corrections to legacy question content. Never mutates question_bank; proposals are not active until a separately tested V1.1 read path applies approved revisions.';

insert into public.tka_question_content_revisions
  (question_id, revision_label, field_changes, rationale, evidence_note)
values
(
 '373b130b-2436-41d4-b024-a4bc2f9f2411',
 'audit22-hint-context-v1',
 '{"hint_text":"Perhatikan tindakan Kura-kura saat anak Bebek terjatuh. Apa yang dilakukan Kura-kura dengan kelebihan yang dimilikinya?"}'::jsonb,
 'Petunjuk lama membahas sampiran, isi, dan rima pantun, padahal stimulus merupakan cerita fabel. Petunjuk baru mengarahkan siswa kembali pada bukti dalam cerita tanpa membocorkan jawaban.',
 'Stimulus berkisah tentang Kura-kura yang menyelamatkan anak Bebek; tidak terdapat struktur pantun.'
),
(
 '60cc947c-482e-41e1-8afc-9fd3d70c6906',
 'audit22-hint-context-v1',
 '{"hint_text":"Perhatikan isi pidato dan tujuan kerja sama antara orang tua dan sekolah. Kalimat penutup yang tepat sebaiknya merangkum ajakan yang sesuai dengan tujuan tersebut."}'::jsonb,
 'Petunjuk lama membahas pantun, sedangkan stimulus merupakan kutipan pidato. Petunjuk baru menuntun siswa mencocokkan penutup dengan tujuan pidato.',
 'Stimulus berupa kutipan pidato kepada wali murid tentang sinergi rumah dan sekolah.'
),
(
 '703474d0-c87f-4cdc-95aa-91f28ceffe72',
 'audit22-hint-context-v1',
 '{"hint_text":"Cocokkan setiap pernyataan dengan urutan peristiwa dalam cerita. Perhatikan kapan Kuda menemukan kulit Harimau dan apa yang membuat penyamarannya terbongkar."}'::jsonb,
 'Petunjuk lama membahas pantun, sedangkan stimulus merupakan fabel. Petunjuk baru mengarahkan siswa memeriksa urutan dan kesesuaian informasi.',
 'Stimulus berupa fabel Kuda yang memakai kulit Harimau; tidak terdapat struktur pantun.'
),
(
 'e872085d-1ee3-45cb-857d-6b801eefbc02',
 'audit22-hint-context-v1',
 '{"hint_text":"Perhatikan keterangan tempat pada narasi dan dialog tokoh. Latar tempat adalah lokasi berlangsungnya peristiwa."}'::jsonb,
 'Petunjuk lama membahas pantun, sedangkan stimulus merupakan naskah drama. Petunjuk baru mengarahkan siswa menemukan informasi latar secara tekstual.',
 'Stimulus berupa dialog drama yang secara eksplisit menyebut taman kota.'
),
(
 '13f9aace-e7e8-4c4c-8015-a0c0d2130b5f',
 'audit22-explanation-fpb-v1',
 '{"explanation_text":"Untuk membagi 60 botol sampo, 84 sabun batang, dan 48 pasta gigi ke dalam sebanyak mungkin bingkisan dengan isi setiap jenis barang sama pada tiap bingkisan, gunakan FPB.\n\nFaktorisasi prima: 60 = 2² × 3 × 5; 84 = 2² × 3 × 7; 48 = 2⁴ × 3.\n\nFPB(60, 84, 48) = 2² × 3 = 12. Jadi ada 12 bingkisan. Setiap bingkisan berisi 60 ÷ 12 = 5 botol sampo, 84 ÷ 12 = 7 sabun batang, dan 48 ÷ 12 = 4 pasta gigi.\n\nPernyataan 1 benar karena ada 12 bingkisan untuk 12 penerima. Pernyataan 2 benar karena setiap bingkisan berisi 7 sabun batang. Pernyataan 3 salah karena pasta gigi (4) lebih sedikit daripada sampo (5)."}'::jsonb,
 'Penjelasan lama salah menyebut KPK. Pembagian menjadi kelompok sebanyak mungkin dengan isi seragam menggunakan FPB; faktorisasi dan hasil hitung dikoreksi.',
 'Hitung ulang langsung: FPB(60,84,48)=12; isi per paket 5, 7, dan 4.'
),
(
 '019a8c57-4deb-4491-b732-5aa5cb0ac469',
 'audit22-hint-geometry-v1',
 '{"hint_text":"Ingat sifat trapesium sama kaki: hanya satu pasang sisi berhadapan yang sejajar, kedua kaki sama panjang, sudut-sudut pada masing-masing alas sama besar, dan kedua diagonal sama panjang. Periksa setiap pernyataan berdasarkan sifat tersebut."}'::jsonb,
 'Petunjuk lama membahas diskon dan belanja, tidak berkaitan dengan geometri. Hanya petunjuk yang diusulkan; kunci dan penjelasan ditahan karena redaksi pernyataan (1) dan opsi perlu ditinjau ulang.',
 'Daftar sifat pada stimulus memuat pernyataan sudut yang ambigu; jangan menyetujui kunci sampai opsi dan gambar sumber diperiksa.'
),
(
 '0317891e-97a4-4781-9da8-9eccf78a562a',
 'audit22-hint-and-unit-v1',
 '{"hint_text":"Bedakan luas permukaan (satuan persegi, cm²) dan volume (satuan kubik, cm³). Untuk bagian dalam kotak, tentukan ukuran sisi setelah memperhitungkan ketebalan kayu. Periksa kembali ukuran yang digunakan pada setiap pernyataan.","option_replacements":[{"index":2,"text":"Volume kotak tersebut adalah $13.824 \\text{cm}^{3}$"}]}'::jsonb,
 'Petunjuk lama membahas diskon, tidak berkaitan dengan bangun ruang. Opsi volume memakai satuan luas cm²; diusulkan menjadi cm³. Kunci dan uraian lengkap belum diubah karena harus dicocokkan dengan gambar dan seluruh perhitungan.',
 'Stimulus menyatakan kotak berbentuk kubus dengan ketebalan; pernyataan volume harus menggunakan satuan kubik. Gambar sumber tetap perlu diverifikasi sebelum persetujuan.'
)

,
(
 '033cc80b-6f2e-43d6-ba04-8213a922bc06',
 'audit25-explanation-evidence-v1',
 '{"explanation_text":"Pernyataan 1 benar. Teks menjelaskan istilah khusus, misalnya navigasi otonom sebagai kemampuan bergerak mandiri dan LiDAR sebagai sistem pemindaian laser atau pendeteksi rintangan. Pernyataan 2 tidak tepat karena teks memuat istilah teknis seperti navigasi otonom, LiDAR, dan Fleet Management System yang tidak semuanya merupakan istilah sehari-hari. Pernyataan 3 benar karena istilah khusus diberi penjelasan di dalam teks dan glosarium menjelaskan arti kompartemen."}'::jsonb,
 'Penjelasan lama hanya mengulang urutan benar/salah. Usulan baru mengaitkan setiap penilaian dengan bukti tekstual.',
 'Stimulus robot pengantar makanan memuat definisi navigasi otonom, LiDAR, Fleet Management System, dan glosarium kompartemen; kunci [true,false,true].'
),
(
 '2ab93a12-2964-452d-8826-d4769680ef2c',
 'audit25-explanation-evidence-v1',
 '{"explanation_text":"Jawaban yang benar adalah (A) dan (C). Pada teks, sensor LiDAR dijelaskan sebagai sistem pemindaian laser yang mendeteksi rintangan di sekitar robot. Pilihan (B) keliru karena pemantauan dari jarak jauh dilakukan oleh Fleet Management System. Pilihan (D) keliru karena kemampuan bergerak mandiri disebut navigasi otonom, bukan LiDAR."}'::jsonb,
 'Penjelasan lama hanya mencantumkan huruf jawaban. Usulan baru membedakan fungsi LiDAR, Fleet Management System, dan navigasi otonom.',
 'Stimulus robot pengantar makanan secara eksplisit mendefinisikan ketiga istilah; kunci MCMA [0,2].'
)
on conflict (question_id, revision_label) do nothing;

commit;
