# Product Requirements Document (PRD)
# E-NOTA by RASH Studio — Aplikasi Nota Digital, Gambar HD & Sinkronisasi Google Sheets

**Versi Dokumen:** 1.0  
**Penyusun:** Kantor AI RASH Studio (Divisi Produk & Rekayasa)  
**Target Platform:** Web App Statis (GitHub Pages / Lokal) + Backend Google Apps Script (GAS) & Google Sheets  
**Model Produk:** Template Siap Pakai & Siap Jual (Multi-Toko via `storeId`)

---

## 1. Ringkasan Eksekutif

**E-NOTA by RASH Studio** adalah aplikasi pembuat nota digital berbasis web (*mobile-first*) yang dirancang khusus untuk pelaku UMKM (Depot Air Minum & Gas, Toko Umum/Kelontong, serta Kuliner & Bakery). Aplikasi ini memungkinkan pemilik usaha membuat nota transaksi dengan cepat hanya lewat tap di layar HP, menghasilkan **Kartu Gambar Nota HD (PNG)** sekaligus **Format Teks WhatsApp**, dan mengirimkannya langsung ke pelanggan.

Pada versi pengembangan terstruktur ini, kode tunggal HTML akan dipisahkan menjadi struktur proyek yang rapi dan dilengkapi **sinkronisasi ke Google Sheets melalui Google Apps Script (`gas/Code.gs`)** dengan pola **`localStorage-first`** (tetap instan dan bisa dipakai saat sinyal lemah/offline, lalu otomatis tersimpan ke spreadsheet pemilik usaha) serta isolasi data menggunakan **`storeId`**.

---

## 2. Tujuan Produk & Nilai Bisnis

1. **Kecepatan Kasir di HP:** Membuat nota dan mengirim ke WhatsApp dalam hitungan detik tanpa pop-up pengganggu.
2. **Tampilan Profesional & Kredibel:** Pelanggan menerima gambar nota rapi lengkap dengan logo usaha, rincian item, status pembayaran/DP, dan nomor rekening yang mudah di-copy.
3. **Siap Jual sebagai Template (Tanpa Edit Kode):** Pembeli template cukup membuka menu **Profil Toko** untuk mengganti nama usaha, logo, warna tema, daftar rekening, preset produk, URL GAS, dan `storeId`.
4. **Anggaran Operasional Rp0:** Berjalan 100% gratis menggunakan HTML/JS statis (GitHub Pages / browser lokal) dan Google Apps Script + Google Sheets milik pembeli sendiri.

---

## 3. Target Pengguna & Peran

| Peran | Deskripsi | Hak Akses |
| :--- | :--- | :--- |
| **Pemilik Usaha / Kasir** | Pengguna utama di HP/laptop untuk mencatat pesanan harian dan mengirim nota ke pelanggan. | Akses penuh: buat nota, kelola produk & harga, ubah Profil Toko, atur URL GAS & `storeId`, serta lihat/sinkronkan data ke Google Sheets. |
| **Pelanggan Akhir** | Penerima nota digital via WhatsApp (gambar PNG atau teks). | Hanya menerima dan membaca nota serta menyalin nomor rekening dari caption WhatsApp. |

---

## 4. Struktur Proyek Target

Proyek akan diorganisasikan dengan pemisahan file yang rapi sebagai berikut:

```text
e-nota-rash-studio/
├── index.html                  # Aplikasi utama (UI Mobile-First, PWA, Canvas PNG Generator, localStorage-first + fetch sync GAS)
├── gas/
│   └── Code.gs                 # Backend REST API Google Apps Script (doGet, doPost, auto-setup Google Sheets, isolasi storeId)
└── docs/
    ├── PANDUAN-SETUP.md        # Panduan langkah demi langkah setup Google Sheets, deploy GAS, & pasang URL + Store ID
    └── PRIVACY-POLICY.md       # Kebijakan privasi data lokal (localStorage) & penyimpanan mandiri di Google Sheets pengguna
```

---

## 5. Persyaratan Fungsional (Fitur Inti & Integrasi)

### 5.1. Identitas Brand, Preset Usaha & Profil Toko
Seluruh pengaturan tersimpan di `localStorage` (`enota_rash_store_config`) dan dapat disinkronkan ke GAS:
- **Identitas Brand:** Header, kartu nota, dan footer menampilkan identitas resmi `E-NOTA by RASH Studio`.
- **Preset Usaha Siap Pakai (1x Klik):**
  1. **Depot & Gas** (`depot`): Tema Biru, produk Air Isi Ulang, Le Minerale, Aqua, Gas 3kg/12kg, Gula Donat.
  2. **Toko Umum** (`toko_umum`): Tema Hijau, produk Beras, Minyak Goreng, Gula, Telur, Air Mineral Dus.
  3. **Kuliner & Bakery** (`kuliner`): Tema Amber, produk Donat Kentang, Roti Sourdough, Kopi Susu, Air Botol.
- **Pengaturan Profil Toko:**
  - Nama Usaha & Subjudul/Tagline.
  - Pilihan 4 Warna Tema: Biru (`sky`), Hijau (`emerald`), Amber (`amber`), Slate (`slate`).
  - **Logo Usaha:** Mendukung logo default (ikon tetesan air untuk Depot / ikon default geometris & opsi kustom) serta upload gambar dari galeri (`FileReader` Base64) atau tempel URL gambar.
  - **Daftar Rekening / Metode Pembayaran:** Input "Atas Nama (`a.n.`)" + daftar dinamis metode pembayaran (misal: BCA, DANA, QRIS) yang bisa ditambah/hapus.
  - **Pesan Penutup Nota:** Teks ucapan terima kasih di bagian bawah nota.
  - **Pengaturan Sinkronisasi GAS & `storeId`:** Input `Store ID` unik (contoh: `TOKO-001` atau otomatis dibuatkan ID acak unik jika kosong) dan input `URL Web App GAS`, disertai tombol **Tes Koneksi / Sinkronkan Sekarang** dan status indikator koneksi.

### 5.2. Manajemen Produk, Kategori Berurutan & Multi-Variasi Harga
- **Urutan Kategori Tetap:**
  1. **Isi Ulang** (`isi_ulang`) — selalu tampil paling atas.
  2. **Air Kemasan & Dus** (`air_kemasan`)
  3. **Gas** (`gas`)
  4. **Lainnya** (`lainnya`)
- **Tanpa Duplikasi & Multi-Variasi Harga:**
  - Normalisasi otomatis saat memuat dan menyimpan: nama barang yang sama (case-insensitive) digabungkan ke 1 kartu produk dengan array harga terurut naik (`prices: [5000, 6000]`).
  - Mendukung deteksi kategori otomatis (`auto`) maupun pilihan manual di modal **Atur Menu**.
  - Tap harga langsung menambah `+1` ke keranjang.
- **Tambah Item Manual:** Form cepat di bawah katalog produk untuk barang insidental (Nama, Qty, Harga).

### 5.3. UX Mobile-First & Alur Kasir Cepat
- **Tipografi Besar & Jelas:** Ukuran teks minimal `text-sm`/`text-base` dengan kontras tinggi agar mudah dibaca di layar HP.
- **Tanggal Fleksibel:** Otomatis terisi tanggal hari ini format Indonesia (contoh: `Minggu, 29 Nov 2026`), dilengkapi tombol cepat **Hari Ini**, **Kemarin**, input teks manual, dan pemilih kalender (`<input type="date">`).
- **Autocomplete & Simpan Otomatis Pelanggan:**
  - Saat mengetik nama pelanggan, dropdown menampilkan saran dari riwayat pelanggan tersimpan.
  - Pelanggan baru otomatis tersimpan ke `localStorage` (dan antrean sync GAS) saat input kehilangan fokus (`onblur`), saat unduh/kirim/salin nota, atau saat menekan tombol **Baru** (dengan badge singkat `"Tersimpan"`).
- **Keranjang Mengambang Tanpa Toast Penghalang:**
  - Menambah item ke keranjang **tidak memunculkan pop-up toast** yang menghalangi layar.
  - Tombol **Keranjang Mengambang (Floating Cart Pill)** muncul di pojok kanan bawah dengan animasi denyut ringan, menampilkan total qty dan nominal, serta melakukan *smooth scroll* ke rincian pesanan saat disentuh.
  - Toast notifikasi hanya muncul untuk aksi konfirmasi penting (Salin teks, Unduh PNG, Simpan profil/produk, Status sync).
- **Pembayaran / DP & Status:** Input jumlah *Sudah Bayar / DP* (otomatis menghitung *Sisa Tagihan*) dan 3 tombol status cepat: `Normal`, `LUNAS`, `BELUM LUNAS`.
- **Pratinjau 2 Mode & Bilah Tombol Bawah 1 Baris:**
  - Tab **Kartu Gambar** (pratinjau visual + render Canvas 2x Retina HD PNG) dan Tab **Format Teks** (teks monospace rapi untuk WhatsApp).
  - Bilah tombol bawah (`fixed bottom-0` di HP/tablet) selalu 1 baris ringkas yang berubah dinamis mengikuti tab aktif:
    - Tab *Kartu Gambar*: `Kirim Gambar WA` + `Unduh PNG`
    - Tab *Format Teks*: `Kirim Teks WA` + `Salin Teks`

### 5.4. Pengiriman WhatsApp & Caption Rekening Otomatis
- Saat menekan **Kirim Gambar WA**:
  - Menghasilkan file PNG HD dari `<canvas>`.
  - Menggunakan `navigator.share({ files, title, text })` pada browser HP yang mendukung Web Share API.
  - Jika perangkat/browser tidak mendukung share file langsung (misal desktop), gambar otomatis disalin ke clipboard + diunduh, lalu muncul banner panduan cepat **"Buka WhatsApp Sekarang"**.
  - **Caption Otomatis (`buildImageShareCaption`):** Menyertakan nama toko, nama pelanggan, total/sisa tagihan, dan **daftar nomor rekening + atas nama secara otomatis** dalam format teks bersih agar pelanggan mudah melakukan *copy-paste* nomor rekening di WhatsApp.

### 5.5. Arsitektur Sinkronisasi GAS (`localStorage-first`) & Isolasi `storeId`
- **Prinsip `localStorage-first`:**
  1. Setiap perubahan data (buat/kirim nota, pelanggan baru, perubahan produk, perubahan profil toko) **langsung disimpan ke `localStorage`** secara sinkron (0ms delay).
  2. Jika `URL GAS` dan `storeId` sudah diisi, frontend mengirim data secara asinkron di latar belakang menggunakan:
     ```javascript
     fetch(gasUrl, {
       method: 'POST',
       headers: { 'Content-Type': 'text/plain;charset=utf-8' },
       body: JSON.stringify({ action, storeId, payload })
     })
     ```
     *(Penggunaan `text/plain;charset=utf-8` wajib untuk menghindari error CORS preflight `OPTIONS` pada Google Apps Script).*
  3. Jika pengiriman gagal (offline/sinyal buruk), data masuk ke antrean sinkronisasi lokal (`enota_sync_queue`) dan dicoba kirim ulang saat koneksi kembali atau saat user menekan tombol sinkronisasi manual.
- **Isolasi Data (`storeId`):**
  - Setiap payload ke `gas/Code.gs` wajib menyertakan `storeId`.
  - Di Google Sheets, setiap baris data memiliki kolom `store_id` sehingga data antar toko/pembeli template tetap terisolasi dan aman meskipun memakai satu spreadsheet atau saat pembeli menguji beberapa toko.

---

## 6. Arsitektur Backend Google Apps Script (`gas/Code.gs`) & Skema Google Sheets

### 6.1. Struktur Sheet Otomatis (`setupDatabase`)
Jika sheet belum ada, `Code.gs` otomatis membuat tab berikut beserta header-nya:

1. **`Profil_Toko`**
   - Kolom: `store_id | store_name | store_subtitle | theme_id | account_holder | payments_json | closing_message | updated_at`
2. **`Produk`**
   - Kolom: `store_id | product_id | name | prices_json | category | updated_at`
3. **`Pelanggan`**
   - Kolom: `store_id | customer_name | created_at`
4. **`Transaksi_Nota`**
   - Kolom: `timestamp | store_id | receipt_id | receipt_date | customer_name | items_json | total | paid_amount | remaining | status | source_action`

### 6.2. Endpoint API (`doGet` & `doPost`)
- **`doGet(e)`**:
  - `?action=ping&storeId=...` → Mengecek status koneksi GAS dan mengembalikan `{ ok: true, storeId, serverTime }`.
  - `?action=pull&storeId=...` → Mengambil data profil toko, produk, dan daftar pelanggan milik `storeId` terkait (berguna saat ganti HP/browser).
- **`doPost(e)`**:
  - Mem-parsing `JSON.parse(e.postData.contents)` dari payload `text/plain;charset=utf-8`.
  - Menangani `action`:
    - `save_transaction`: Menyimpan riwayat nota ke `Transaksi_Nota` (dengan `LockService` agar aman dari tabrakan tulis bersamaan).
    - `sync_customer`: Menyimpan pelanggan baru ke `Pelanggan` jika belum ada untuk `storeId` tersebut.
    - `sync_presets`: Memperbarui daftar produk untuk `storeId` terkait.
    - `sync_store_profile`: Memperbarui konfigurasi toko di `Profil_Toko`.
    - `sync_all`: Sinkronisasi penuh profil + produk + pelanggan sekaligus.

---

## 7. Dokumentasi Pendukung (`docs/`)

1. **`docs/PANDUAN-SETUP.md`**
   - Ditulis dengan bahasa ramah pemula (tanpa jargon teknis rumit).
   - Langkah 1: Membuat Google Spreadsheet baru & membuka Apps Script.
   - Langkah 2: Menyalin isi `gas/Code.gs` dan menjalankan fungsi inisialisasi (opsional, karena auto-setup).
   - Langkah 3: Deploy Web App (*Execute as: Me*, *Who has access: Anyone*) dan menyalin URL Web App.
   - Langkah 4: Membuka `index.html` → menu **Profil Toko** → tempel URL GAS & atur `Store ID` → klik **Tes Koneksi**.
   - Langkah 5: Panduan pasang ke layar utama HP (Add to Home Screen / PWA) dan cara pemakaian harian.

2. **`docs/PRIVACY-POLICY.md`**
   - Menjelaskan bahwa seluruh data usaha (profil, produk, pelanggan, dan nota) disimpan secara lokal di browser perangkat pengguna (`localStorage`) dan hanya dikirim ke Google Spreadsheet milik pengguna sendiri apabila pengguna mengisi URL Google Apps Script.
   - Menjelaskan bahwa RASH Studio tidak mengumpulkan, melihat, atau menyimpan data transaksi pengguna di server pihak ketiga mana pun.

---

## 8. Kriteria Keberhasilan & Uji Mutu (QA Checklist)

- [ ] Seluruh fitur pada `index.html` awal tetap berjalan 100% (preset usaha, warna tema, logo, kategori berurutan, multi-variasi harga, autocomplete pelanggan, keranjang mengambang tanpa toast, Canvas PNG HD, caption WA dengan nomor rekening, bilah tombol bawah 1 baris).
- [ ] Panel pengaturan **URL GAS & Store ID** tersedia rapi di modal **Profil Toko** dan tersimpan di `localStorage`.
- [ ] Mode offline / tanpa URL GAS tetap berjalan normal tanpa error (`localStorage-first`).
- [ ] Saat URL GAS aktif, transaksi nota, pelanggan baru, produk, dan profil toko berhasil tercatat di Google Sheets sesuai `storeId` tanpa error CORS.
- [ ] `docs/PANDUAN-SETUP.md` dan `docs/PRIVACY-POLICY.md` lengkap, akurat, dan mudah diikuti pengguna awam.
