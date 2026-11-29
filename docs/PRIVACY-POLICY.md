# Kebijakan Privasi — E-NOTA by RASH Studio

**Pembaruan Terakhir:** 29 November 2026

Kebijakan Privasi ini menjelaskan bagaimana aplikasi **E-NOTA by RASH Studio** mengelola data Anda saat menggunakan aplikasi nota digital ini.

---

## 1. Prinsip Penyimpanan Lokal (`localStorage-first`)

Secara bawaan, **E-NOTA by RASH Studio** berjalan sepenuhnya di perangkat Anda (*client-side*):
- Data **Profil Toko** (nama usaha, tagline, warna tema, logo, daftar rekening, dan pesan penutup), **Daftar Produk**, **Daftar Pelanggan**, serta **Antrean Sinkronisasi** disimpan secara lokal di penyimpanan browser perangkat Anda (`localStorage`).
- **RASH Studio tidak memiliki server pusat** yang mengumpulkan, membaca, atau menyimpan data transaksi maupun data pelanggan Anda.

---

## 2. Sinkronisasi Google Apps Script & Google Sheets (Opsional)

Apabila Anda mengaktifkan fitur sinkronisasi dengan memasukkan **URL Web App Google Apps Script** dan **Store ID** di menu **Profil Toko**:
- Data transaksi nota, pelanggan, produk, dan profil toko hanya dikirim langsung dari browser Anda ke **Google Apps Script (`gas/Code.gs`)** dan **Google Spreadsheet milik akun Google Anda sendiri**.
- Komunikasi dilakukan langsung antara perangkat Anda dan endpoint Google Apps Script yang Anda deploy sendiri.
- Anda memegang kendali penuh untuk melihat, mengedit, mengekspor, atau menghapus seluruh data tersebut kapan saja di Google Sheets Anda.

---

## 3. Penggunaan Fitur Perangkat (Kamera/Galeri, Clipboard & WhatsApp)

- **Upload Logo Kustom:** Gambar logo yang Anda unggah diproses langsung di browser (`FileReader`) dan disimpan di `localStorage` perangkat Anda tanpa diunggah ke server pihak ketiga.
- **Berbagi ke WhatsApp & Unduh PNG:** Gambar nota dirender langsung di browser melalui `<canvas>`. Saat Anda menekan tombol kirim/salin, teks atau gambar hanya diteruskan ke aplikasi WhatsApp atau clipboard perangkat Anda atas perintah Anda sendiri.

---

## 4. Kontak

Jika Anda memiliki pertanyaan terkait privasi atau penggunaan template **E-NOTA by RASH Studio**, silakan hubungi kami melalui:
- **WhatsApp:** `085174273313`
- **Etalase Resmi:** https://lynk.id/rashstudio
