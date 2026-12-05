# CropWise — Smart Crop Recommendation Dashboard (3D + Machine Learning)

Website dashboard rekomendasi tanaman berbasis eksperimen [`CropWise_Final (1).ipynb`](./CropWise_Final%20(1).ipynb) dengan model **Random Forest** (200 trees, akurasi uji **99,55%**) dan **Decision Tree** (akurasi uji **98,18%**) pada 2.200 sampel dan 22 komoditas pertanian.

Disusun untuk **Saskia Shafira**.

## Fitur Utama
- **Landing Page 3D Interaktif**: Halaman utama langsung menampilkan ekosistem tanaman 3D berukuran besar (Padi, Kopi, Apel, Kelapa, Jagung, Anggur, Semangka) lengkap dengan prediksi Random Forest real-time dan akses langsung ke Dashboard maupun Studio 3D tanpa login.
- **Studio Prediksi & Visualisasi 3D Layar Lebar**:
  - 7 parameter tanah & iklim interaktif (`N`, `P`, `K`, `temperature`, `humidity`, `ph`, `rainfall`).
  - **Ekosistem Tanaman 3D (Three.js / React Three Fiber)** berukuran besar lengkap dengan tombol **Perbesar (Layar Penuh)**, efek hujan, sinar matahari, embun, lapisan tanah, dan pin sensor IoT.
  - Perbandingan langsung **Random Forest vs Decision Tree**, grafik Top-5 probabilitas, Radar Chart profil lahan vs ideal tanaman, analisis kesenjangan hara & saran pemupukan/irigasi, serta **Explainable AI (Jalur Keputusan Decision Tree)**.
- **Evaluasi Model & Eksplorasi Dataset (Notebook Analytics)**: Replikasi interaktif seluruh evaluasi notebook — tabel metrik GridSearchCV 5-fold, Feature Importance, Confusion Matrix 22×22 interaktif, laporan per kelas, histogram distribusi 7 fitur, dan matriks korelasi 7×7.
- **Ensiklopedia 22 Tanaman + Inspektor 3D**: Cari & filter semua 22 komoditas lengkap dengan rentang parameter dataset dan tampilan 3D.
- **Prediksi Massal CSV**: Unggah CSV berisi banyak titik lahan untuk rekomendasi massal dan ekspor hasil CSV.
- **Riwayat Prediksi & Profil Lahan**: Simpan, muat ulang ke Studio 3D, edit profil **Saskia Shafira**, dan ekspor riwayat.

## Cara Menjalankan

```bash
cd web
npm install
npm run dev
```
Lalu buka **http://127.0.0.1:5173/** di browser.
