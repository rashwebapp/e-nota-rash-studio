# Panduan Setup & Operasional SaaS — E-NOTA by RASH Studio

Selamat datang di **E-NOTA by RASH Studio**! Aplikasi ini mendukung model **SaaS Link Aktif (Rp29rb)** sehingga pembeli cukup membuka link khusus dari Anda tanpa perlu setting teknis apa pun.

---

## Bagian 0: Cara Aktivasi Pembeli Baru (Khusus Admin RASH Studio)

Setelah pembeli membayar di Lynk.id (`https://lynk.id/rashstudio`) atau WhatsApp (`085174273313`):
1. Buka Google Spreadsheet **`Database E-NOTA by RASH Studio`** di Google Drive Anda, lalu buka tab **`Lisensi_Toko`**.
2. Tambahkan 1 baris baru di bawah contoh `ENOTA-DEMO01`:
   - **`store_id`:** Kode unik toko (huruf besar tanpa spasi, contoh: `WARUNG-ANI01`).
   - **`nama_toko`:** Nama usaha pembeli.
   - **`pemilik` & `whatsapp`:** Nama dan nomor WA pembeli.
   - **`paket`:** `SaaS 29rb`
   - **`status`:** `AKTIF` *(ubah jadi `NONAKTIF` jika ingin menonaktifkan akses sync cloud)*.
3. Kirimkan link berikut ke WhatsApp pembeli:
   `https://rashwebapp.github.io/e-nota-rash-studio/?store=WARUNG-ANI01`
4. Pembeli langsung buka link tersebut di HP, tekan **Tambahkan ke Layar Utama**, dan langsung siap pakai!

---

## Bagian 1: Menyiapkan Google Apps Script (Auto-Setup Drive & Sheets)

Anda **tidak perlu membuat Google Spreadsheet secara manual**. Cukup pasang skrip berikut, maka folder Google Drive (`E-NOTA by RASH Studio`) dan file Spreadsheet (`Database E-NOTA by RASH Studio`) akan dibuat otomatis:

1. **Buka Google Apps Script**
   - Buka [script.google.com](https://script.google.com) dan klik **Proyek baru (New project)** (atau buka dari menu **Ekstensi → Apps Script** di Google Sheets jika Anda sudah punya spreadsheet).
2. **Salin Kode Backend (`gas/Code.gs`)**
   - Hapus seluruh kode bawaan (`function myFunction() {}`) di editor Apps Script.
   - Buka file `gas/Code.gs` dari paket proyek ini, salin seluruh isinya, lalu tempel ke editor Apps Script.
   - Klik ikon **Simpan (Save)** atau tekan `Ctrl + S` / `Cmd + S`.
3. **Jalankan `setupDatabase` (Auto-Setup Drive & Sheets)**
   - Di menu atas editor Apps Script, pastikan fungsi yang dipilih adalah `setupDatabase`, lalu klik **Jalankan (Run)**.
   - Saat diminta izin akses Google Drive & Sheets, klik **Tinjau Izin** → pilih akun Google Anda → **Lanjutan (Advanced)** → **Buka proyek (unsafe)** → **Izinkan (Allow)**.
   - Di *Log eksekusi* akan muncul link menuju Spreadsheet & Folder Drive yang baru otomatis dibuatkan untuk Anda.
4. **Deploy sebagai Web App**
   - Klik tombol **Terapkan (Deploy)** di kanan atas → pilih **Deployment baru (New deployment)**.
   - Klik ikon roda gigi di samping *Pilih jenis (Select type)* → pilih **Aplikasi web (Web app)**.
   - Atur konfigurasi berikut:
     - **Deskripsi:** `API E-NOTA v1`
     - **Jalankan sebagai (Execute as):** `Saya (Me)`
     - **Yang memiliki akses (Who has access):** `Siapa saja (Anyone)`
   - Klik **Terapkan (Deploy)**.
   - Jika diminta **Otorisasi akses**, pilih akun Google Anda → klik **Lanjutan (Advanced)** → **Buka proyek (unsafe)** → **Izinkan (Allow)**.
5. **Salin URL Web App**
   - Setelah selesai, salin **URL Aplikasi Web** yang berakhiran `/exec` (contoh: `https://script.google.com/macros/s/AKfycb.../exec`).

---

## Bagian 2: Menghubungkan Aplikasi (`index.html`) dengan Google Sheets

1. Buka aplikasi `index.html` di browser HP atau laptop (atau melalui GitHub Pages Anda).
2. Tekan tombol **Profil Toko** di pojok kanan atas.
3. Sesuaikan **Nama Usaha**, **Tagline**, **Warna Tema**, **Logo** (tetesan air bawaan atau upload gambar sendiri), serta **Daftar Rekening**.
4. Gulir ke bagian **Sinkronisasi Google Sheets (GAS)**:
   - **Store ID:** Pastikan terisi ID unik toko Anda (misalnya `ENOTA-TOKO01`). `Store ID` menjaga data toko Anda tetap terisolasi dan rapi di Google Sheets.
   - **URL Web App Google Apps Script:** Tempel URL `/exec` yang tadi Anda salin.
5. Tekan tombol **Tes Koneksi**. Jika muncul pesan *"Koneksi Google Sheets berhasil!"*, tekan **Kirim Semua** untuk mengunggah profil, produk, dan pelanggan awal ke spreadsheet Anda.
6. Tekan **Simpan & Tutup**.

> **Catatan:** Setelah tersambung, setiap nota yang Anda unduh/kirim ke WhatsApp, pelanggan baru, dan perubahan produk akan otomatis tersimpan ke tab `Transaksi_Nota`, `Pelanggan`, `Produk`, dan `Profil_Toko` di Google Sheets Anda. Jika sedang offline, data tetap tersimpan di HP dan otomatis dikirim ulang saat internet kembali aktif.

---

## Bagian 3: Pasang di Layar Utama HP (Seperti Aplikasi Android/iPhone)

- **Android (Chrome):** Buka alamat E-NOTA → ketuk titik tiga di kanan atas → pilih **Tambahkan ke layar utama (Add to Home screen)** → **Instal**.
- **iPhone (Safari):** Buka alamat E-NOTA → ketuk ikon **Bagikan (Share)** di bawah → pilih **Tambah ke Layar Utama (Add to Home Screen)**.

---

## Bantuan & Layanan Pelanggan

Jika membutuhkan bantuan setup atau kustomisasi lanjutan, hubungi **RASH Studio**:
- **WhatsApp:** `085174273313`
- **Etalase Produk Digital:** https://lynk.id/rashstudio
