# Spesifikasi Knowledge Base, Fuzzy Logic & Route Optimizer
**Proyek:** Sistem Rekomendasi Rute & Prioritas Wisata/Kuliner Lokal Kota Medan  
**Disusun oleh:** Tora (Knowledge Engineer & Data Curator)  
**Acuan untuk:** `backend/app/fuzzy_engine.py` & `backend/app/route_optimizer.py`

---

## 1. Skema Dataset (`backend/data/destinasi_medan.csv`)
Dataset menggunakan pemisah koma (`,`) tanpa tanda koma di dalam nilai teks:
- `place_id` (int): ID unik destinasi (1 - 50)
- `place_name` (string): Nama tempat wisata atau kuliner
- `category` (string): `"Wisata"` atau `"Kuliner"`
- `latitude` (float): Koordinat lintang (minimal 4-6 digit desimal)
- `longitude` (float): Koordinat bujur (minimal 4-6 digit desimal)
- `price` (int): Estimasi biaya rata-rata per orang dalam Rupiah (`0` jika gratis)
- `rating` (float): Rating tempat skala `1.0` - `5.0`
- `review_count` (int): Jumlah ulasan pengguna
- `open_time` (string): Jam buka format 24 jam (`HH:MM`)
- `close_time` (string): Jam tutup format 24 jam (`HH:MM`)
- `visit_duration` (int): Estimasi durasi kunjungan standar dalam satuan menit

---

## 2. Fungsi Keanggotaan Fuzzy (Membership Functions)
Metode inferensi menggunakan **Mamdani** (atau **Sugeno** dengan nilai konstan `Rendah=25`, `Sedang=60`, `Tinggi=90`) dan defuzzifikasi **Centroid**.

### A. Variabel Input 1: `distance` (Jarak dari titik user dalam km, Semesta: `0 - 20`)
- **Dekat:** Trapesium `[0, 0, 2.0, 4.0]`
- **Sedang:** Segitiga `[2.5, 5.5, 8.5]`
- **Jauh:** Trapesium `[7.0, 10.0, 20.0, 20.0]`

### B. Variabel Input 2: `price` (Harga rata-rata dalam Rupiah, Semesta: `0 - 200000`)
- **Murah:** Trapesium `[0, 0, 15000, 30000]`
- **Sedang:** Segitiga `[20000, 50000, 80000]`
- **Mahal:** Trapesium `[65000, 90000, 200000, 200000]`

### C. Variabel Input 3: `rating` (Kualitas ulasan skala 1.0 - 5.0, Semesta: `1.0 - 5.0`)
- **Rendah:** Trapesium `[1.0, 1.0, 3.0, 3.6]`
- **Cukup:** Segitiga `[3.3, 3.9, 4.4]`
- **Tinggi:** Trapesium `[4.1, 4.5, 5.0, 5.0]`

### D. Variabel Output: `priority_score` (Skor Prioritas Rekomendasi, Semesta: `0 - 100`)
- **Tidak Direkomendasikan (Rendah):** Trapesium `[0, 0, 25, 45]`
- **Dipertimbangkan (Sedang):** Segitiga `[35, 55, 75]`
- **Sangat Direkomendasikan (Tinggi):** Trapesium `[65, 80, 100, 100]`

---

## 3. Matriks 27 Aturan IF-THEN Fuzzy Logic

| No | Jarak (`distance`) | Harga (`price`) | Rating (`rating`) | Output (`priority_score`) |
|---|---|---|---|---|
| 1 | Dekat | Murah | Tinggi | Tinggi |
| 2 | Dekat | Murah | Cukup | Tinggi |
| 3 | Dekat | Murah | Rendah | Sedang |
| 4 | Dekat | Sedang | Tinggi | Tinggi |
| 5 | Dekat | Sedang | Cukup | Sedang |
| 6 | Dekat | Sedang | Rendah | Rendah |
| 7 | Dekat | Mahal | Tinggi | Sedang |
| 8 | Dekat | Mahal | Cukup | Sedang |
| 9 | Dekat | Mahal | Rendah | Rendah |
| 10 | Sedang | Murah | Tinggi | Tinggi |
| 11 | Sedang | Murah | Cukup | Sedang |
| 12 | Sedang | Murah | Rendah | Rendah |
| 13 | Sedang | Sedang | Tinggi | Sedang |
| 14 | Sedang | Sedang | Cukup | Sedang |
| 15 | Sedang | Sedang | Rendah | Rendah |
| 16 | Sedang | Mahal | Tinggi | Sedang |
| 17 | Sedang | Mahal | Cukup | Rendah |
| 18 | Sedang | Mahal | Rendah | Rendah |
| 19 | Jauh | Murah | Tinggi | Sedang |
| 20 | Jauh | Murah | Cukup | Sedang |
| 21 | Jauh | Murah | Rendah | Rendah |
| 22 | Jauh | Sedang | Tinggi | Sedang |
| 23 | Jauh | Sedang | Cukup | Rendah |
| 24 | Jauh | Sedang | Rendah | Rendah |
| 25 | Jauh | Mahal | Tinggi | Rendah |
| 26 | Jauh | Mahal | Cukup | Rendah |
| 27 | Jauh | Mahal | Rendah | Rendah |

*(Catatan tambahan opsional: Jika dua tempat memiliki `priority_score` identik, gunakan `review_count` lebih tinggi sebagai tie-breaker).*

---

## 4. Logika Pengurutan Rute (`route_optimizer.py`)

Alur pemrosesan saat user menekan tombol cari rekomendasi dari frontend:

1. **Input User:**
   - Koordinat awal (`user_lat`, `user_lon`) — *default: Lapangan Merdeka Medan (`3.5914`, `98.6775`)*.
   - Maksimal bujet (`max_budget` dalam Rp) & jumlah jam tersedia (`available_minutes`, misal 180 menit).
   - Jam mulai berangkat (`start_time`, misal `"13:00"`).
   - Filter kategori (`"Semua"`, `"Wisata"`, atau `"Kuliner"`).

2. **Tahap 1 — Hard Filtering (Eliminasi Awal):**
   - Buang destinasi yang tidak sesuai filter kategori.
   - Buang destinasi yang memiliki `price > max_budget`.
   - Buang destinasi yang sudah tutup saat `start_time` (periksa `open_time` dan `close_time`, perhatikan tempat yang tutup lewat tengah malam seperti `"00:00"`).

3. **Tahap 2 — Evaluasi Skor Fuzzy:**
   - Hitung jarak Haversine dari titik awal user ke seluruh kandidat yang lolos Tahap 1.
   - Masukkan `(distance, price, rating)` tiap kandidat ke `fuzzy_engine.py` untuk mendapatkan `priority_score` (`0 - 100`).
   - Urutkan kandidat berdasarkan `priority_score` tertinggi, ambil maksimal **Top-5** kandidat terbaik.

4. **Tahap 3 — Optimasi Urutan Rute (Greedy Nearest-Neighbor + Simulasi Waktu & Bujet):**
   - Mulai dari titik awal user (`current_pos = user_pos`, `sisa_bujet = max_budget`, `sisa_waktu = available_minutes`).
   - Selama masih ada kandidat di daftar Top-5:
     1. Hitung jarak Haversine dari `current_pos` ke semua kandidat tersisa.
     2. Pilih kandidat terdekat (atau dengan rasio `priority_score / jarak` terbaik agar tetap relevan).
     3. Estimasi waktu tempuh: `travel_time = (jarak_km / 25.0) * 60` (asumsi kecepatan rata-rata dalam kota Medan 25 km/jam).
     4. Cek kecukupan kendala: apakah `sisa_bujet >= price` DAN `sisa_waktu >= (travel_time + visit_duration)` serta tempat masih buka saat tiba?
     5. Jika **Ya**: masukkan ke daftar `rute_final`, kurangi `sisa_bujet` dan `sisa_waktu`, perbarui jam sekarang, dan pindahkan `current_pos` ke lokasi tempat tersebut.
     6. Jika **Tidak**: lewati kandidat tersebut dan cek kandidat berikutnya sampai habis.

     ---

## 5. Penjelasan Rasional Logika & Skenario Pengujian

### A. Dasar Penentuan Batasan Himpunan Fuzzy
1. **Jarak (`0 - 20 km`):** Wilayah inti Kota Medan (radius Lapangan Merdeka ke Kesawan, Maimun, atau Medan Baru) berada di kisaran `0 - 4 km` (*Dekat*), area perluasan komersial dan kampus (`4 - 8 km`) masuk kategori *Sedang*, dan area pinggiran kota seperti Marelan atau Johor bagian selatan (`> 7 km`) masuk kategori *Jauh*.
2. **Harga (`Rp0 - Rp200.000`):** Disesuaikan dengan daya beli mahasiswa dan wisatawan lokal Medan. Jajanan kaki lima dan tiket masuk wisata publik berada di rentang `Rp0 - Rp30.000` (*Murah*), makan siang standar/kafe di `Rp20.000 - Rp80.000` (*Sedang*), dan restoran keluarga/durian/seafood di atas `Rp65.000` (*Mahal*).
3. **Rating (`1.0 - 5.0`):** Pada platform peta digital, tempat layak kunjung umumnya memiliki rating `>= 4.1` (*Tinggi*), sementara skor di bawah `3.6` tergolong kurang direkomendasikan (*Rendah*).

### B. Rasionalitas Matriks IF-THEN Rules
- **Prioritas Efisiensi Lokal:** Tempat dengan kondisi *Jauh* dan *Mahal* tetap diberi output *Rendah* meskipun rating-nya *Tinggi* (Aturan #25), karena tujuan utama sistem adalah wisata/kuliner lokal yang praktis dan efisien.
- **Dukungan Wisata Publik Gratis:** Lokasi berbiaya `Rp0` (misal: Lapangan Merdeka, Masjid Raya Al-Mashun) mendapat derajat keanggotaan penuh (`1.0`) pada himpunan *Murah*. Jika rating-nya *Tinggi*, sistem memberikan skor prioritas maksimal sehingga user dengan bujet sangat terbatas tetap memperoleh rekomendasi berkualitas.
- **Alasan Pemisahan Scoring Fuzzy & Urutan Rute:** Skor Fuzzy hanya menentukan **tempat mana yang layak dipilih** (Top-$N$). Urutan kunjungan wajib dihitung ulang menggunakan *Greedy Nearest-Neighbor* dari titik ke titik agar user tidak diarahkan bolak-balik antar-ujung kota hanya karena selisih skor Fuzzy yang tipis.

### C. Tiga Skenario Uji Logika (Acuan QA & Demo)
1. **Skenario Normal (Wisata Akhir Pekan):** Titik awal Lapangan Merdeka (`3.5914, 98.6775`), bujet `Rp150.000`, waktu `180 menit`, jam mulai `13:00`. Sistem harus menghasilkan kombinasi tempat ikonik terdekat dengan total biaya dan waktu di bawah batas.
2. **Skenario Kasus Batas — Bujet Minim:** Bujet `Rp20.000`, waktu `120 menit`. Sistem harus menyaring restoran mahal dan memprioritaskan wisata gratis (`Rp0`) atau kuliner kaki lima murah (seperti Pokat Kocok Sumber / Pajus).
3. **Skenario Kasus Batas — Waktu Malam / Mepet:** Jam mulai `21:30`, waktu `60 menit`. Sistem harus otomatis menggugurkan tempat yang tutup sore (seperti Istana Maimun atau Soto Sinar Pagi) dan hanya merekomendasikan kuliner malam yang masih buka (seperti Merdeka Walk atau Ucok Durian).