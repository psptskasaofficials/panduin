# Arsitektur integrasi KITAPANDU.ID dan PANDU TKA V1.1

Tanggal: 6 Desember 2026  
Status: keputusan arsitektur untuk implementasi bertahap; belum mengubah produksi.

## Keputusan

KITAPANDU.ID menjadi portal layanan komersial dan pemesanan. PANDU TKA tetap menjadi aplikasi operasional utama dan satu-satunya sumber kebenaran untuk identitas sekolah, akun pengguna, autentikasi, peran, serta hak akses fitur.

Tidak dibuat sistem akun sekolah/guru/murid kedua di KITAPANDU.ID. Tidak ada migrasi atau duplikasi akun.

## Batas tanggung jawab

### KITAPANDU.ID — portal layanan
- Menampilkan informasi produk, paket, harga, syarat, dan panduan.
- Menerima pemesanan paket dari sekolah yang sudah terdaftar di PANDU TKA.
- Menyimpan nomor order, paket yang dipesan, nilai tagihan, status pembayaran, bukti/metadata verifikasi, dan riwayat transaksi.
- Menampilkan instruksi pembayaran manual dan status order.
- Menyampaikan permintaan aktivasi/perpanjangan/pembatalan ke PANDU TKA melalui API server-to-server yang terautentikasi.
- Menampilkan tautan dan panduan login PANDU TKA; portal tidak mengelola kredensial PANDU TKA.

### PANDU TKA — aplikasi dan sumber kebenaran
- Mengelola data sekolah dan seluruh akun: kepala sekolah, guru, murid, pengawas, dan admin.
- Mengelola autentikasi, sesi, peran, serta hubungan pengguna dengan sekolah.
- Menyimpan status entitlement/langganan dan periode aktif yang benar-benar diberlakukan.
- Memeriksa entitlement di server pada setiap fitur Premium; UI saja tidak boleh menjadi pengaman.
- Menyediakan fitur operasional, termasuk Bank Soal Privat Premium, review AI, persetujuan sekolah, dan antrean kurasi Admin.
- Mencatat audit aktivasi/perubahan entitlement.

## Alur target

1. Sekolah masuk ke KITAPANDU.ID dan memilih paket.
2. Sekolah mengidentifikasi dirinya menggunakan referensi sekolah yang telah ada di PANDU TKA. Portal memvalidasi sekolah melalui API terbatas; tidak membuat sekolah atau akun baru.
3. Portal membuat order dengan ID unik dan status awal menunggu pembayaran.
4. Sekolah mengikuti instruksi pembayaran manual dan mengirim bukti/nomor referensi pembayaran jika diperlukan.
5. Petugas berwenang memeriksa pembayaran. Tidak ada payment gateway, checkout otomatis, atau webhook pembayaran pada tahap ini.
6. Setelah verifikasi, portal mengirim permintaan aktivasi yang ditandatangani/terautentikasi ke endpoint server PANDU TKA.
7. PANDU TKA memvalidasi order reference, sekolah, paket yang diizinkan, masa aktif, aktor, dan idempotency key. PANDU TKA kemudian membuat/memperbarui entitlement.
8. Portal membaca status aktivasi dari PANDU TKA dan menampilkan status, masa aktif, serta tautan login aplikasi.
9. Pengguna sekolah login dan bekerja hanya di PANDU TKA dengan akun yang sudah ada.

## Model data dan kepemilikan

| Data | Sistem pemilik |
|---|---|
| Sekolah, NPSN, identitas internal sekolah | PANDU TKA |
| Akun dan kredensial seluruh pengguna | PANDU TKA |
| Role dan relasi pengguna-sekolah | PANDU TKA |
| Katalog paket dan materi pemasaran | KITAPANDU.ID |
| Order, invoice/nomor tagihan, bukti dan status verifikasi pembayaran | KITAPANDU.ID |
| ID order eksternal dan catatan sumber aktivasi | Disimpan sebagai referensi audit di kedua sistem |
| Entitlement, status aktif, tanggal mulai/akhir, hak fitur | PANDU TKA |
| Penggunaan dan audit fitur Premium | PANDU TKA |

PANDU TKA tidak boleh menerima klaim pembayaran langsung dari browser sekolah. Hanya backend KITAPANDU yang terautentikasi dapat mengajukan aktivasi setelah pembayaran diverifikasi oleh petugas.

## Kontrak integrasi minimum

Endpoint yang direncanakan, bukan endpoint produksi yang sudah tersedia:

- `POST /integration/v1/schools/resolve`: mencocokkan NPSN/kode sekolah dan mengembalikan referensi sekolah minimal; tidak mengembalikan data pengguna.
- `POST /integration/v1/orders/activate`: menerima external_order_id, school_id internal yang sudah tervalidasi, plan_code allowlisted, starts_at, ends_at, verified_by, verified_at, dan idempotency_key.
- `GET /integration/v1/entitlements/by-order/{external_order_id}`: membaca hasil aktivasi untuk rekonsiliasi portal.

Persyaratan keamanan:
- Autentikasi server-to-server (misalnya HMAC dengan rotasi secret atau mekanisme token layanan yang setara); secret tidak pernah dikirim ke browser.
- HTTPS, validasi payload ketat, allowlist paket, pembatasan rate, dan audit.
- Idempotency wajib agar retry tidak membuat langganan ganda.
- API tidak menerima school_id yang belum dicocokkan oleh PANDU TKA.
- Tidak ada endpoint untuk membuat akun pengguna, mengatur password, atau mengambil data murid.
- Tidak ada akses langsung portal ke tabel internal PANDU TKA menggunakan service-role key.
- Aktivasi, perpanjangan, pembatalan, dan koreksi harus tercatat sebagai event audit.
- Status entitlement dicek server-side; masa berakhir otomatis menutup akses fitur.

## Strategi implementasi minim perubahan

### Tahap 1 — fondasi PANDU TKA
- Pertahankan model sekolah dan autentikasi saat ini.
- Jadikan entitlement Premium terpusat dan server-side.
- Gunakan alur Admin manual yang sudah ada sebagai mekanisme aktivasi awal.
- Uji isolasi sekolah dan masa aktif.

### Tahap 2 — portal KITAPANDU
- Bangun katalog, order, instruksi pembayaran manual, unggah/metadata bukti, status verifikasi, dan halaman status layanan.
- Hubungkan order ke sekolah yang sudah ada.
- Jangan membuat akun sekolah atau sistem login PANDU TKA baru.

### Tahap 3 — integrasi aktivasi
- Tambahkan endpoint server-to-server dengan autentikasi dan idempotency.
- Petugas memverifikasi pembayaran di portal, lalu meminta PANDU TKA mengaktifkan entitlement.
- PANDU TKA tetap menjadi otoritas final atas status Premium.
- Tambahkan rekonsiliasi order portal terhadap entitlement PANDU TKA.

## Batasan dan perlindungan

- Cakupan implementasi PANDU TKA V1.1 tetap SD/SMP, Bahasa Indonesia dan Matematika.
- Paket lain dapat ditambahkan ke katalog/allowlist secara bertahap; jangan mengaktifkan fitur yang belum tersedia.
- Paket tidak mengubah role/jabatan pengguna. Paket hanya memberi entitlement fitur.
- V1, branch `main`, RPC V1, dan produksi tidak diubah oleh dokumen arsitektur ini.
- Migration Premium yang sudah ada tetap belum diterapkan ke Supabase aktif sampai lingkungan V1.1 dipastikan aman dan validasi CI lulus.
- PR #11 tetap Draft dan tidak digabung/deploy.
- Tidak ada payment gateway. Pembayaran dan verifikasi dilakukan manual.

## Kriteria penerimaan sebelum integrasi produksi

1. Satu sekolah hanya terhubung ke satu identitas sekolah kanonis PANDU TKA.
2. Tidak ada akun duplikat atau password PANDU TKA yang tersimpan di KITAPANDU.
3. Order yang belum diverifikasi tidak dapat mengaktifkan entitlement.
4. Permintaan aktivasi palsu dari browser ditolak.
5. Retry order yang sama idempotent.
6. Entitlement kedaluwarsa/tercabut langsung ditolak oleh endpoint fitur Premium.
7. Sekolah A tidak dapat membaca atau mengubah order/soal privat sekolah B.
8. Perubahan status dan aktor dapat diaudit.
9. Pengguna tetap login dan bekerja di PANDU TKA.
10. Tidak ada perubahan pada V1 atau deployment produksi tanpa persetujuan eksplisit.
