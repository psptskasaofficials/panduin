# PANDU TKA V1.1 — Triase Bukti Sumber Batch 01
Tanggal: 6 Desember 2026  
Branch: `feat/pandu-tka-v1-1`  
Cakupan: 10 butir `hold_source` SD/SMP Bahasa Indonesia dan Matematika.

## Metode
- Membaca ulang record bank soal, payload stimulus, opsi/kunci, hint, pembahasan, dan metadata URL sumber pada Supabase.
- Mencoba membuka aset gambar resmi Pusmendik yang dirujuk oleh payload. Akses langsung melalui pemeriksa web tidak berhasil untuk aset yang dicoba; tidak ada salinan sumber lengkap yang dapat dipastikan dari data teks yang tersedia.
- Tidak mengganti bukti sumber dengan asumsi, ringkasan pembahasan, atau sumber sekunder yang belum dibuktikan identik dengan stimulus asli.

## Keputusan
- Seluruh 10 butir tetap `hold_source`.
- Tidak ada perubahan teks soal, opsi, kunci, stimulus, status aktif, atau riwayat jawaban siswa.
- Tidak ada gate yang dinaikkan hanya karena URL sumber tercatat di database. URL saja tidak membuktikan isi aset dapat dibaca atau cocok dengan butir.
- Untuk membuka hold, diperlukan aset sumber yang benar-benar dapat diperiksa atau transkripsi lengkap yang dapat ditautkan dan diverifikasi terhadap sumber resmi.

## Catatan integritas
Triase ini tidak mengesahkan kunci pada butir yang ditahan. Butir tetap dikecualikan dari pelepasan dan diagnosis sampai bukti sumber dipulihkan serta diperiksa.

## Snapshot database setelah triase
- 304 butir aktif dalam cakupan.
- 233 `content_pass`, 57 `hold_visual`, 10 `hold_source`, 4 `hold_safety`.
- Tidak ada penghapusan/nonaktifasi butir atau perubahan riwayat siswa.
- Generator tetap disabled; mapping approved tetap 0; PR #11 tetap Draft dan belum merge; tidak ada deployment production.
