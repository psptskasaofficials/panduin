-- Melengkapi 30 butir soal Matematika SMP (TKA 2025 / Pusmendik SMP Paket 2) dengan hint spesifik, pembahasan kunci jawaban langkah demi langkah, perapian stimulus, dan pengaitan soal berseri.

-- 1. Soal No. 1: Operasi Bilangan Berpangkat
UPDATE public.question_bank
SET hint_text = 'Gunakan sifat pangkat dengan basis sama: a^m × a^n = a^(m+n) untuk pembilang, lalu a^p ÷ a^q = a^(p-q).',
    petunjuk_visual = 'Gunakan sifat pangkat dengan basis sama: a^m × a^n = a^(m+n) untuk pembilang, lalu a^p ÷ a^q = a^(p-q).',
    explanation_text = 'Kunci: (C) 7^(-3). Langkah: (7^3 × 7^(-4)) / 7^2 = 7^(3 + (-4)) / 7^2 = 7^(-1) / 7^2 = 7^(-1 - 2) = 7^(-3).'
WHERE id = 'ce6c5d6a-6a00-49cd-929b-995da425be16';

-- 2. Soal No. 2 (Seri Bacaan 1: Cashback Rina #1)
UPDATE public.question_bank
SET hint_text = 'Hitung cashback untuk transaksi Rp50.000,00 pada tiap voucher: (persen × Rp50.000,00), pastikan tidak melebihi batas maksimal, lalu pilih yang hasilnya lebih dari Rp10.000,00.',
    petunjuk_visual = 'Hitung cashback untuk transaksi Rp50.000,00 pada tiap voucher: (persen × Rp50.000,00), pastikan tidak melebihi batas maksimal, lalu pilih yang hasilnya lebih dari Rp10.000,00.',
    explanation_text = 'Kunci: Voucher A dan Voucher D ([0, 3]). Untuk belanja Rp50.000,00: Voucher A = 25% × 50.000 = Rp12.500 (> Rp10.000); Voucher B = 5% × 50.000 = Rp2.500; Voucher C = 10% × 50.000 = Rp5.000; Voucher D = 40% × 50.000 = Rp20.000 (sesuai batas maks Rp20.000 dan > Rp10.000).',
    linked_group_id = 'a1000001-2025-4000-8000-000000000001',
    linked_order = 1
WHERE id = 'dfab6696-6875-4e1c-91d1-57cb103fea08';

-- 3. Soal No. 3 (Seri Bacaan 1: Cashback Rina #2)
UPDATE public.question_bank
SET hint_text = 'Bandingkan cashback A (25%, maks Rp100.000), B (5%, maks Rp200.000), dan D (40%, maks Rp20.000) untuk masing-masing nominal belanja: Rp50.000, Rp200.000, dan Rp2.500.000.',
    petunjuk_visual = 'Bandingkan cashback A (25%, maks Rp100.000), B (5%, maks Rp200.000), dan D (40%, maks Rp20.000) untuk masing-masing nominal belanja: Rp50.000, Rp200.000, dan Rp2.500.000.',
    explanation_text = 'Kunci: [Benar, Salah, Salah]. (1) Belanja Rp50.000: D = Rp20.000 terbesar → Benar. (2) Belanja Rp200.000: A = Rp50.000 > D = Rp20.000 > B = Rp10.000, sehingga B bukan terbesar → Salah. (3) Belanja Rp2.500.000: B = Rp125.000 > A (mentok maks Rp100.000) > D (maks Rp20.000), sehingga A bukan terbesar → Salah.',
    linked_group_id = 'a1000001-2025-4000-8000-000000000001',
    linked_order = 2
WHERE id = '8f708871-c9fb-4d3f-b50e-f1b0d77fb7a7';

-- 4. Soal No. 4: Mengurutkan Desimal Buah Vitamin C (rapikan tabel stimulus)
UPDATE public.question_bank
SET stimulus_type = 'tabel_json',
    stimulus_content = '{"title":"Data Ukuran dan Kandungan Air Keempat Buah","headers":["Buah","Berat (gr)","Kandungan Air (mL)"],"rows":[["Buah A","118,4","96,3"],["Buah B","130,7","150"],["Buah C","130,55","140"],["Buah D","96,255","118,15"]]}'::jsonb,
    stimulus_data = '{"title":"Data Ukuran dan Kandungan Air Keempat Buah","headers":["Buah","Berat (gr)","Kandungan Air (mL)"],"rows":[["Buah A","118,4","96,3"],["Buah B","130,7","150"],["Buah C","130,55","140"],["Buah D","96,255","118,15"]]}'::jsonb,
    hint_text = 'Bandingkan angka desimal dari nilai tempat paling kiri (ratusan, puluhan, satuan, lalu persepuluhan: 130,7 sama dengan 130,70 dibandingkan dengan 130,55).',
    petunjuk_visual = 'Bandingkan angka desimal dari nilai tempat paling kiri (ratusan, puluhan, satuan, lalu persepuluhan: 130,7 sama dengan 130,70 dibandingkan dengan 130,55).',
    explanation_text = 'Kunci: (B) Buah B. Berat terbesar adalah Buah B (130,70 gr > 130,55 gr > 118,4 gr > 96,255 gr) dan kandungan airnya juga paling banyak (150 mL).'
WHERE id = '33dcf368-6343-44c4-bdda-92c96b8786e3';

-- 5. Soal No. 5: Suhu Penyimpanan FDA
UPDATE public.question_bank
SET hint_text = 'Lihat suhu "Daging Unggas" pada infografis FDA (karena ayam termasuk daging unggas) dan ingat bahwa tanda negatif (−) berarti di bawah 0 °C.',
    petunjuk_visual = 'Lihat suhu "Daging Unggas" pada infografis FDA (karena ayam termasuk daging unggas) dan ingat bahwa tanda negatif (−) berarti di bawah 0 °C.',
    explanation_text = 'Kunci: (C) 19 derajat di bawah 0 °C. Pada poster FDA tertera rekomendasi suhu Daging Unggas = -19 °C, yang bermakna 19 derajat di bawah 0 °C.'
WHERE id = '6e6951fb-006b-45ff-9819-8602d8835f71';

-- 6. Soal No. 6: Unsur Bentuk Aljabar
UPDATE public.question_bank
SET hint_text = 'Variabel adalah huruf peubah, koefisien adalah angka pengali di depan suku bervariabel (perhatikan tanda negatif), dan konstanta adalah suku bilangan tetap beserta tandanya.',
    petunjuk_visual = 'Variabel adalah huruf peubah, koefisien adalah angka pengali di depan suku bervariabel (perhatikan tanda negatif), dan konstanta adalah suku bilangan tetap beserta tandanya.',
    explanation_text = 'Kunci: [Benar, Salah, Benar]. Pada 2ab − b² + 3a²b + ab² − 5: (1) Hanya ada 2 variabel yaitu a dan b → Benar. (2) Konstantanya adalah -5, bukan 5 → Salah. (3) Koefisien tiap suku bervariabel berturut-turut 2, -1, 3, dan 1 → Benar.'
WHERE id = 'da78e442-1093-4de4-bd49-50aacec8e14e';

-- 7. Soal No. 7: Diagram Panah Fungsi vs Bukan Fungsi
UPDATE public.question_bank
SET hint_text = 'Syarat relasi dari A ke B disebut fungsi: SETIAP anggota himpunan asal A harus memiliki TEPAT SATU pasangan di B (tidak boleh kosong dan tidak boleh bercabang).',
    petunjuk_visual = 'Syarat relasi dari A ke B disebut fungsi: SETIAP anggota himpunan asal A harus memiliki TEPAT SATU pasangan di B (tidak boleh kosong dan tidak boleh bercabang).',
    explanation_text = 'Kunci: [Bukan Fungsi, Bukan Fungsi, Fungsi]. Diagram 1 & 2 bukan fungsi karena anggota 13 bercabang dua dan 17 tidak punya pasangan. Diagram 3 merupakan fungsi karena 5, 9, 13, dan 17 masing-masing tepat berpasangan satu kali.'
WHERE id = '750e5ef9-9171-43f2-b8d7-8ab4d823cffa';

-- 8. Soal No. 8: Grafik Tarif Air PDAM
UPDATE public.question_bank
SET hint_text = 'Cari tarif per m³ dari kemiringan grafik: setiap naik 10 m³ tarif naik Rp20.000,00 (berarti Rp2.000/m³), di atas biaya pasang awal Rp800.000,00.',
    petunjuk_visual = 'Cari tarif per m³ dari kemiringan grafik: setiap naik 10 m³ tarif naik Rp20.000,00 (berarti Rp2.000/m³), di atas biaya pasang awal Rp800.000,00.',
    explanation_text = 'Kunci: [Benar, Benar, Salah]. Persamaan tarif = 800.000 + 2.000x. Untuk total Rp920.000: 2.000x = 120.000 → x = 60 m³ (Benar) dan biaya tanpa pasang baru = Rp120.000 (Benar). Untuk mencapai Rp1.000.000 diperlukan 200.000 / 2.000 = 100 m³, bukan < 90 m³ (Salah).'
WHERE id = '2ee6a63d-ff04-4d0f-a6b2-768993268994';

-- 9. Soal No. 9: Koordinat Kartesius Pekarangan Rumah
UPDATE public.question_bank
SET hint_text = 'Cocokkan tiap titik (x, y) pada kuadran peta: tentukan apakah titik masuk ke Lokasi 1, 3, atau 4 (bukan Lokasi 2) dan pastikan petaknya belum terisi tanaman lain.',
    petunjuk_visual = 'Cocokkan tiap titik (x, y) pada kuadran peta: tentukan apakah titik masuk ke Lokasi 1, 3, atau 4 (bukan Lokasi 2) dan pastikan petaknya belum terisi tanaman lain.',
    explanation_text = 'Kunci: [Bisa, Tidak bisa, Tidak bisa]. (9, -2) berada di Lokasi 4 dan lahannya masih kosong → Bisa ditanami. (-2, 9) berada di Lokasi 2 (tidak dipilih Ayunda) → Tidak bisa. (-9, -9) di Lokasi 3 tetapi sudah ditempati tanaman → Tidak bisa.'
WHERE id = '9a04de6c-f94f-4545-9d1c-c5e48d122938';

-- 10. Soal No. 10: Pertidaksamaan Linear Satu Variabel
UPDATE public.question_bank
SET hint_text = 'Kumpulkan suku bervariabel x di ruas kiri dan konstanta di ruas kanan (3x + 2x ≤ 7 − 17). Ingat tanda ≤ digambarkan dengan bulatan penuh.',
    petunjuk_visual = 'Kumpulkan suku bervariabel x di ruas kiri dan konstanta di ruas kanan (3x + 2x ≤ 7 − 17). Ingat tanda ≤ digambarkan dengan bulatan penuh.',
    explanation_text = 'Kunci: (A). 3x + 17 ≤ 7 − 2x ⇒ 5x ≤ −10 ⇒ x ≤ −2. Pada garis bilangan ditunjukkan dengan titik penuh di −2 dan panah mengarah ke kiri.'
WHERE id = 'a56c5c48-8723-4113-85ad-71dabfe942e6';

-- 11. Soal No. 11: SPLDV Jajanan Tradisional
UPDATE public.question_bank
SET hint_text = 'Hitung banyak kotak hijau (p = putu mayang) dan kotak merah (c = pancong) pada tiap tumpukan: 3p + 2c = 58.000 dan 2p + 3c = 62.000, lalu eliminasi.',
    petunjuk_visual = 'Hitung banyak kotak hijau (p = putu mayang) dan kotak merah (c = pancong) pada tiap tumpukan: 3p + 2c = 58.000 dan 2p + 3c = 62.000, lalu eliminasi.',
    explanation_text = 'Kunci: (C) Rp44.000,00. Dari 3p + 2c = 58.000 dan 2p + 3c = 62.000 diperoleh p = Rp10.000 dan c = Rp14.000. Maka 3p + 1c = 3(10.000) + 14.000 = Rp44.000,00.'
WHERE id = '19e6b6ca-11db-488f-bf8a-fa1d74ec66e7';

-- 12. Soal No. 12: Pemodelan Aljabar Buku & Pulpen
UPDATE public.question_bank
SET hint_text = 'Nyatakan belanja Rino sebagai (4x + 3y). Tiko membeli 2× bagian Rino dan Bayu 3× bagian Rino, lalu jumlahkan koefisien suku sejenis.',
    petunjuk_visual = 'Nyatakan belanja Rino sebagai (4x + 3y). Tiko membeli 2× bagian Rino dan Bayu 3× bagian Rino, lalu jumlahkan koefisien suku sejenis.',
    explanation_text = 'Kunci: (A) 24x + 18y. Total = (1 + 2 + 3)(4x + 3y) = 6(4x + 3y) = 24x + 18y.'
WHERE id = '929671f6-9fce-48d0-bb0c-1a68b3b02b60';

-- 13. Soal No. 13: Rumus Fungsi Linear Kuota Internet
UPDATE public.question_bank
SET hint_text = 'Cari selisih harga per 1 GB dari dua pasangan berurutan (misal dari x = 5 ke x = 10), lalu substitusikan kembali ke f(x) = ax + b untuk mencari konstanta b.',
    petunjuk_visual = 'Cari selisih harga per 1 GB dari dua pasangan berurutan (misal dari x = 5 ke x = 10), lalu substitusikan kembali ke f(x) = ax + b untuk mencari konstanta b.',
    explanation_text = 'Kunci: (D) f(x) = 1.800x + 5.000. Gradien a = (23.000 − 14.000)/(10 − 5) = 9.000/5 = 1.800. Substitusi (5, 14.000): 1.800(5) + b = 14.000 → b = 5.000.'
WHERE id = '10340a94-576e-4d11-82ff-d65506e4ff43';

-- 14. Soal No. 14 (Seri Bacaan 2: Susunan Batu Bata #1)
UPDATE public.question_bank
SET hint_text = 'Hitung banyak segitiga dan persegi panjang pada Tingkat 1 (1+2=3), Tingkat 2 (2+3=5), dan Tingkat 3 (3+4=7), lalu temukan pola Un = 2n + 1.',
    petunjuk_visual = 'Hitung banyak segitiga dan persegi panjang pada Tingkat 1 (1+2=3), Tingkat 2 (2+3=5), dan Tingkat 3 (3+4=7), lalu temukan pola Un = 2n + 1.',
    explanation_text = 'Kunci: (D) 21 batu bata. Pada tingkat ke-n terdapat n segitiga dan (n + 1) persegi panjang, sehingga totalnya 2n + 1. Untuk n = 10: 10 + 11 = 21 batu bata.',
    linked_group_id = 'a1000002-2025-4000-8000-000000000002',
    linked_order = 1
WHERE id = '51a61841-9857-4ca5-9b91-b10d528a3501';

-- 15. Soal No. 15 (Seri Bacaan 2: Susunan Batu Bata #2)
UPDATE public.question_bank
SET hint_text = 'Jumlahkan untuk 9 tingkat: segitiga = 1 + 2 + ... + 9 dan persegi panjang = 2 + 3 + ... + 10 untuk 1 pagar, lalu kalikan 2 untuk dua pagar dan bandingkan dengan persediaan.',
    petunjuk_visual = 'Jumlahkan untuk 9 tingkat: segitiga = 1 + 2 + ... + 9 dan persegi panjang = 2 + 3 + ... + 10 untuk 1 pagar, lalu kalikan 2 untuk dua pagar dan bandingkan dengan persediaan.',
    explanation_text = 'Kunci: [Salah, Benar, Salah]. Untuk 1 pagar (9 tingkat): segitiga = 45, persegi panjang = 54. Untuk 2 pagar butuh 90 segitiga (kurang 90 − 60 = 30, bukan 15 → Salah) dan 108 persegi panjang (kurang 108 − 80 = 28 → Benar). Total kekurangan = 30 + 28 = 58 (bukan 43 → Salah).',
    linked_group_id = 'a1000002-2025-4000-8000-000000000002',
    linked_order = 2
WHERE id = '146ef2a0-40ac-4b47-b54f-bac5993683b6';

-- 16. Soal No. 16: Sudut Berpelurus
UPDATE public.question_bank
SET hint_text = 'Sudut di atas garis lurus AB berjumlah 180°, sehingga 72° + (4x + 12)° = 180°.',
    petunjuk_visual = 'Sudut di atas garis lurus AB berjumlah 180°, sehingga 72° + (4x + 12)° = 180°.',
    explanation_text = 'Kunci: (B) 24°. Karena berpelurus: 72 + 4x + 12 = 180 ⇒ 4x + 84 = 180 ⇒ 4x = 96 ⇒ x = 24°.'
WHERE id = '1c117d03-2458-4a85-9cc9-67e103b36201';

-- 17. Soal No. 17: Jaring-jaring Prisma Segitiga
UPDATE public.question_bank
SET hint_text = 'Bayangkan melipat sisi tegak bernomor 1, 2, dan 3 melingkari alas nomor 2, lalu tutup sisi ABC melipat dari rusuk AB sehingga sisi BC bertemu tegak 2 dan sisi AC bertemu tegak 3.',
    petunjuk_visual = 'Bayangkan melipat sisi tegak bernomor 1, 2, dan 3 melingkari alas nomor 2, lalu tutup sisi ABC melipat dari rusuk AB sehingga sisi BC bertemu tegak 2 dan sisi AC bertemu tegak 3.',
    explanation_text = 'Kunci: (C) 3. Saat sisi tegak 1, 2, 3 dibentuk melingkari segitiga alas 4 dan tutup ABC dilipat pada engsel AB, rusuk AC menutup tepat ke rusuk sisi tegak nomor 3.'
WHERE id = 'be3040df-ada9-4841-b48b-b52c649d3468';

-- 18. Soal No. 18: Sudut pada Garis Sejajar
UPDATE public.question_bank
SET hint_text = 'Gunakan hubungan sudut sehadap dan dalam berseberangan pada dua garis sejajar p dan q serta garis transversal yang membentuk sudut 46°.',
    petunjuk_visual = 'Gunakan hubungan sudut sehadap dan dalam berseberangan pada dua garis sejajar p dan q serta garis transversal yang membentuk sudut 46°.',
    explanation_text = 'Kunci: (A) 46. Melalui hubungan sudut sehadap/berseberangan pada garis sejajar p dan q yang dipotong transversal bersudut 46°, diperoleh besar sudut b = 46°.'
WHERE id = '7bf6488d-8a5b-4d65-935e-384e3ac281c1';

-- 19. Soal No. 19: Teorema Pythagoras Pagar Tangga
UPDATE public.question_bank
SET hint_text = 'Hitung tinggi total tangga dari banyak anak tangga × 25 cm, lalu gunakan Teorema Pythagoras c = √(alas² + tinggi²) untuk mencari panjang pagar dan pilih bahan ≥ c dengan sisa terkecil.',
    petunjuk_visual = 'Hitung tinggi total tangga dari banyak anak tangga × 25 cm, lalu gunakan Teorema Pythagoras c = √(alas² + tinggi²) untuk mencari panjang pagar dan pilih bahan ≥ c dengan sisa terkecil.',
    explanation_text = 'Kunci: (C) Pagar besi. Setelah menentukan panjang sisi miring rancangan pagar tangga menggunakan Teorema Pythagoras (dalam meter), pagar aluminium (4,5 m) dan meranti (4 m) tidak mencukupi, sedangkan pagar besi (5,5 m) cukup dengan sisa lebih sedikit dibanding kayu jati (6 m).'
WHERE id = '3a4fcd1b-c6cd-4671-ae40-688f2c2e0539';

-- 20. Soal No. 20: Translasi Segitiga Kongruen
UPDATE public.question_bank
SET hint_text = 'Translasi hanya menggeser bangun tanpa memutar atau mengubah ukuran/arah sisi, sehingga sisi-sisi yang bersesuaian tetap memiliki gradien sama.',
    petunjuk_visual = 'Translasi hanya menggeser bangun tanpa memutar atau mengubah ukuran/arah sisi, sehingga sisi-sisi yang bersesuaian tetap memiliki gradien sama.',
    explanation_text = 'Kunci: (C) sejajar. Sifat utama translasi adalah menggeser posisi tanpa rotasi maupun refleksi, sehingga sisi bayangan ΔPQR dengan ΔKLM yang kongruen dan sejajar tetap saling sejajar.'
WHERE id = '395c0087-8304-475b-af6d-a402fdb47869';

-- 21. Soal No. 21: Perbandingan Luas Juring Lingkaran
UPDATE public.question_bank
SET hint_text = 'Pada lingkaran yang sama, luas juring berbanding lurus dengan sudut pusatnya (bandingkan sudut A = 70° dan sudut C = 35°).',
    petunjuk_visual = 'Pada lingkaran yang sama, luas juring berbanding lurus dengan sudut pusatnya (bandingkan sudut A = 70° dan sudut C = 35°).',
    explanation_text = 'Kunci: (B) Luas juring C setengah dari luas juring A. Karena sudut pusat C = 35° = ½ × 70° (sudut pusat A), maka luas juring C setengah dari luas juring A.'
WHERE id = '212ece1c-8db2-4b8a-b25c-95ae3cfe70b1';

-- 22. Soal No. 22: Kesebangunan Dua Persegi Panjang
UPDATE public.question_bank
SET hint_text = 'Cari lebar persegi panjang besar dari Luas ÷ panjang = 320 ÷ 20, lalu gunakan perbandingan kesebangunan panjang 20 : 5 (4 : 1) untuk mencari lebar persegi panjang kecil.',
    petunjuk_visual = 'Cari lebar persegi panjang besar dari Luas ÷ panjang = 320 ÷ 20, lalu gunakan perbandingan kesebangunan panjang 20 : 5 (4 : 1) untuk mencari lebar persegi panjang kecil.',
    explanation_text = 'Kunci: (B) 18 cm. Lebar besar = 320 / 20 = 16 cm. Skala kesebangunan = 5 / 20 = 1/4, sehingga lebar kecil = 16 × 1/4 = 4 cm. Keliling kecil = 2 × (5 + 4) = 18 cm.'
WHERE id = 'c7f0beb1-bbec-450d-b931-578e992058c9';

-- 23. Soal No. 23 (Seri Bacaan 3: Tangki Minyak Pak Dodi #1)
UPDATE public.question_bank
SET hint_text = 'Ubah semua ukuran tangki B (8 dm × 2,2 m × 1 m) ke dm (= liter), hitung volume penuh, kurangi 300 × 2 liter untuk botol, lalu bagi sisanya dengan 5 liter per jeriken.',
    petunjuk_visual = 'Ubah semua ukuran tangki B (8 dm × 2,2 m × 1 m) ke dm (= liter), hitung volume penuh, kurangi 300 × 2 liter untuk botol, lalu bagi sisanya dengan 5 liter per jeriken.',
    explanation_text = 'Kunci: Pernyataan 1 dan 2 ([0, 1]). Volume tangki B = 8 × 22 × 10 = 1.760 liter. Isi 300 botol = 600 liter. Sisa = 1.160 liter → 1.160 / 5 = 232 jeriken (habis tanpa sisa). Jadi botol (300) > jeriken (232) dan total kemasan = 300 + 232 = 532.',
    linked_group_id = 'a1000003-2025-4000-8000-000000000003',
    linked_order = 1
WHERE id = '9e33a55c-55c2-411d-baf3-c68c67f5de0c';

-- 24. Soal No. 24 (Seri Bacaan 3: Tangki Minyak Pak Dodi #2)
UPDATE public.question_bank
SET hint_text = 'Hitung Volume Tangki A = 960 L dan Tangki B = 1.760 L. Cek syarat: setiap orang harus mendapat KEDUA jenis minyak, semua habis terbagi, dan sisa volume harus kelipatan penuh jeriken pembeli lainnya (25 L atau 30 L).',
    petunjuk_visual = 'Hitung Volume Tangki A = 960 L dan Tangki B = 1.760 L. Cek syarat: setiap orang harus mendapat KEDUA jenis minyak, semua habis terbagi, dan sisa volume harus kelipatan penuh jeriken pembeli lainnya (25 L atau 30 L).',
    explanation_text = 'Kunci: [Tidak Mungkin, Mungkin, Tidak Mungkin]. (1) 32 × 30 L = 960 L mengambil seluruh jenis A sehingga Pak Angga tak dapat jenis A → Tidak Mungkin. (2) Pak Angga 24×25=600 L A (sisa 360 L = 12×30 L untuk Bu Susi) & 44×25=1.100 L B (sisa 660 L = 22×30 L) → Mungkin. (3) 21×30=630 L A menyisakan 330 L yang tidak habis dibagi 25 L → Tidak Mungkin.',
    linked_group_id = 'a1000003-2025-4000-8000-000000000003',
    linked_order = 2
WHERE id = '61789a55-2f91-4c4b-9950-ef0901d80a75';

-- 25. Soal No. 25: Diagram Garis Karet & Kelapa
UPDATE public.question_bank
SET hint_text = 'Perhatikan rentang angka sumbu vertikal dan tren nilainya: Karet turun terus dari 3,68 ke 2,60, sedangkan Kelapa bernilai di kisaran 2,81–2,90.',
    petunjuk_visual = 'Perhatikan rentang angka sumbu vertikal dan tren nilainya: Karet turun terus dari 3,68 ke 2,60, sedangkan Kelapa bernilai di kisaran 2,81–2,90.',
    explanation_text = 'Kunci: (D). Diagram D memiliki sumbu vertikal 0–4 dan titik-titiknya cocok tepat dengan data Karet (3,68 → 3,50 → 3,30 → 3,12 → 2,95 → 2,75 → 2,60). Grafik A/B berskala 5,4–6,6 (jumlah karet+kelapa yang salah), sedangkan C memiliki tren titik Kelapa yang tidak sesuai tahunnya.'
WHERE id = '628fcce3-7905-49d3-a5e8-12880d40af15';

-- 26. Soal No. 26 (Seri Game Tory #1: Modus)
UPDATE public.question_bank
SET hint_text = 'Modus adalah nilai durasi bermain (dalam jam) yang paling sering muncul di antara ke-12 minggu pada diagram batang.',
    petunjuk_visual = 'Modus adalah nilai durasi bermain (dalam jam) yang paling sering muncul di antara ke-12 minggu pada diagram batang.',
    explanation_text = 'Kunci: (B) 14 jam. Frekuensi durasi selama 12 minggu: 22 (1×), 20 (2×), 18 (1×), 16 (1×), 14 (4×), 12 (2×), 10 (1×). Nilai yang paling sering muncul adalah 14 jam.',
    linked_group_id = 'a1000004-2025-4000-8000-000000000004',
    linked_order = 1
WHERE id = '397828e4-beb4-4b58-a7e8-95105f3bf871';

-- 27. Soal No. 27 (Seri Game Tory #2: Rata-rata per Fase + perbaiki typo 4 minggu ketiga)
UPDATE public.question_bank
SET question_text = REPLACE(question_text, 'pada minggu ketiga', 'pada 4 minggu ketiga'),
    pertanyaan = REPLACE(pertanyaan, 'pada minggu ketiga', 'pada 4 minggu ketiga'),
    hint_text = 'Hitung rata-rata tiap blok 4 minggu: Minggu 1–4 = (22+20+18+20)/4, Minggu 5–8 = (14+16+14+14)/4, dan Minggu 9–12 = (12+10+14+12)/4, lalu cek selisih tiap fase.',
    petunjuk_visual = 'Hitung rata-rata tiap blok 4 minggu: Minggu 1–4 = (22+20+18+20)/4, Minggu 5–8 = (14+16+14+14)/4, dan Minggu 9–12 = (12+10+14+12)/4, lalu cek selisih tiap fase.',
    explanation_text = 'Kunci: Pernyataan 1 dan 4 ([0, 3]). Rata-rata 4 minggu ke-1 = 20 jam, ke-2 = 14,5 jam, ke-3 = 12 jam, batas dokter = 7 jam. Fase pertama turun 20 − 14,5 = 5,5 jam (Benar); Fase kedua turun 2,5 jam (Salah); Fase akhir turun 5 jam (Salah); Fase penyembuhan (minggu 1–4 ke 9–12) turun 20 − 12 = 8 jam (Benar).',
    linked_group_id = 'a1000004-2025-4000-8000-000000000004',
    linked_order = 2
WHERE id = '39457537-4d98-4f1b-9cff-fb88e5e12c09';

-- 28. Soal No. 28: Peluang Tanpa Pengembalian Saka & Kirana
UPDATE public.question_bank
SET hint_text = 'Kurangi jumlah total kotak (20 − 3 = 17) dan jumlah figur Saka yang tersisa (8 − 1 = 7) setelah pengambilan pertama, lalu hitung P(Saka) = sisa Saka / sisa total.',
    petunjuk_visual = 'Kurangi jumlah total kotak (20 − 3 = 17) dan jumlah figur Saka yang tersisa (8 − 1 = 7) setelah pengambilan pertama, lalu hitung P(Saka) = sisa Saka / sisa total.',
    explanation_text = 'Kunci: (D) 7/17. Setelah Riana mengambil 1 Saka dan 2 Kirana, kotak tersisa 20 − 3 = 17 buah dengan sisa Saka = 8 − 1 = 7 buah. Maka peluang Santi mendapat Saka adalah 7/17.'
WHERE id = '83292adf-669c-42b7-806b-74727578accb';

-- 29. Soal No. 29: Peluang Telur Menetas dalam 10 Hari (rapikan stimulus tanpa tab mentah)
UPDATE public.question_bank
SET stimulus_content = jsonb_set(
        stimulus_content,
        '{body}',
        to_jsonb(
          E'Mesin tetas telur adalah sebuah alat yang digunakan untuk membantu proses penetasan telur. Cara kerja alat atau mesin ini adalah melakukan proses pengeraman tanpa induk dengan menggunakan sebuah lampu pijar. Mesin ini dilengkapi dengan motor yang berfungsi untuk meratakan proses pemanasan telur agar telur dapat menetas secara maksimal. Mesin ini umumnya hanya bisa digunakan untuk menetaskan telur unggas seperti telur ayam, puyuh, bebek, dan entok.\n\nPenetasan berlangsung selama 18 hari terhitung dari awal masuknya telur ke dalam mesin tetas. Dilakukan pengamatan terhadap beberapa telur puyuh dengan usia yang berbeda-beda:\n• Usia 2 hari: 20 telur\n• Usia 4 hari: 35 telur\n• Usia 6 hari: 30 telur\n• Usia 8 hari: 15 telur'::text
        )
    ),
    hint_text = 'Lama penetasan 18 hari: agar menetas dalam 10 hari ke depan, usia telur saat ini harus minimal 18 − 10 = 8 hari. Bagi banyak telur usia ≥ 8 hari dengan total seluruh telur.',
    petunjuk_visual = 'Lama penetasan 18 hari: agar menetas dalam 10 hari ke depan, usia telur saat ini harus minimal 18 − 10 = 8 hari. Bagi banyak telur usia ≥ 8 hari dengan total seluruh telur.',
    explanation_text = 'Kunci: (A) 3/20. Total telur = 20 + 35 + 30 + 15 = 100. Telur yang akan menetas dalam ≤ 10 hari adalah yang usianya ≥ 18 − 10 = 8 hari (15 telur). Peluang = 15/100 = 3/20.'
WHERE id = '592e0f29-0016-404b-9bb3-002b6b37b3f8';

-- 30. Soal No. 30: Estimasi Jumlah Awal Kode Soal dari Peluang
UPDATE public.question_bank
SET hint_text = 'Cari sisa kertas C = (2/7) × 28 = 8, sehingga sisa A + B = 20 dengan B_sisa > 8. Uji tiap opsi B awal dengan mempertimbangkan 3 kemungkinan kode yang diambil guru (A, B, atau C) agar tetap memenuhi A_awal < B_awal dan B_sisa > C_sisa.',
    petunjuk_visual = 'Cari sisa kertas C = (2/7) × 28 = 8, sehingga sisa A + B = 20 dengan B_sisa > 8. Uji tiap opsi B awal dengan mempertimbangkan 3 kemungkinan kode yang diambil guru (A, B, atau C) agar tetap memenuhi A_awal < B_awal dan B_sisa > C_sisa.',
    explanation_text = 'Kunci: 11 lembar, 12 lembar, dan 14 lembar ([1, 2, 3]). Sisa C = (2/7)×28 = 8, sehingga A_sisa + B_sisa = 20 dan B_sisa ≥ 9. Untuk B_awal = 10 tidak memenuhi syarat A_awal < B_awal maupun B_sisa > 8. Nilai B_awal = 11 (diambil 3 dari C), 12 (diambil 3 dari C), dan 14 (diambil 3 dari B atau C) semuanya memenuhi.'
WHERE id = 'c369382b-a102-40fe-90c0-9cfd821e543d';
