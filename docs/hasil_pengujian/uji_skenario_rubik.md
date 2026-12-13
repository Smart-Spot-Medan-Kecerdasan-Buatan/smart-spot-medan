# Daftar Uji Wajib: 3 Skenario (spesifikasi_fuzzy.md bagian 5C)
Penguji: Yuvensius | Data dijalankan 13 Des 2026 di lingkungan sandbox (bukan laptop tim), titik awal Lapangan Merdeka.

| ID | Input | Kriteria lulus | Hasil | Status |
|---|---|---|---|---|
| S1 Normal | Rp150.000, 180 mnt, 13:00 | Biaya dan waktu di bawah batas | Merdeka Walk, London Sumatra, Kuil Mariamman, Taman A. Yani; Rp50.000, 161 mnt, 2,52 km | LULUS |
| S2 Bujet minim | Rp20.000, 120 mnt | Tempat mahal tersaring, gratis/murah diprioritaskan | London Sumatra, Kuil Mariamman, Vihara Gunung Timur; Rp0, 85 mnt | LULUS |
| S3 Malam/mepet | 21:30, 60 mnt, kategori Semua | Tempat tutup sore gugur; hanya kuliner malam | Maimun dan Soto Sinar Pagi gugur, tetapi rute berisi Gedung London Sumatra (wisata) | **LULUS SEBAGIAN / GAGAL kriteria kuliner** |
| S3b (tambahan) | S3 + kategori Kuliner | Rute kuliner malam | Sate Memeng, Rp40.000, 47 mnt | LULUS |

## Temuan S3 (untuk Backend AI dan Knowledge Engineer)
Spesifikasi meminta hanya kuliner malam, sedangkan sistem tidak punya aturan itu. Merdeka Walk (contoh di spesifikasi) dilewati karena butuh 81,7 menit > 60. Pilih salah satu: perbaiki spesifikasi (wisata 24 jam boleh), atau tambahkan aturan kuliner untuk jam malam.

## Kecepatan respons (10 request per skenario, localhost)
| Skenario | Kandidat | Rata-rata server (ms) | Min | Maks | Rata-rata end-to-end (ms) |
|---|---|---|---|---|---|
| S1 | 36 | 448,6 | 383,6 | 499,9 | 455,3 |
| S2 (tanpa jam mulai) | 18 | 212,7 | 169,1 | 294,7 | 216,6 |
| S3 | 15 | 164,1 | 134,7 | 179,2 | 168,1 |

Angka ini tidak bisa dibandingkan langsung dengan waktu_eksekusi.md (716 ms, mesin berbeda). Ulangi di laptop tim untuk angka resmi.

## Catatan
- Skor teratas sekarang 85,91, sedangkan validasi_skor.md lama mencatat 84,44. Dokumen lama perlu diperbarui.
- Banyak tempat berskor identik (85,91), sehingga urutan ditentukan review_count.
- Screenshot di folder screenshot/. Peta dan garis OSRM tidak ikut difoto (hanya panel hasil).
- Respons mentah di respons_api/.
