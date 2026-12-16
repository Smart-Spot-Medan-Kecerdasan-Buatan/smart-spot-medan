# Audit Monotonisitas — Mesin Fuzzy Opsi A (spesifikasi Tora)

Diaudit 14 Desember 2026 terhadap `backend/app/fuzzy_engine.py` versi
Opsi A. Keputusan F-07 diambil 17 Desember 2026: **metode inferensi
final adalah Mamdani**, dan non-monotonisitas lokal di bawah ini
didokumentasikan sebagai keterbatasan sistem.

## Pertanyaan audit

Jika satu input diperburuk (jarak bertambah, harga naik, atau rating
turun) sedangkan input lain tetap, apakah skor prioritas selalu turun
atau tetap? Sifat ini disebut monotonisitas. Konsekuen 27 aturan
memang tersusun monoton terhadap kualitas input, tetapi proses
_clipping_, agregasi maksimum, dan defuzzifikasi _centroid_ pada
Mamdani tidak menjamin skor akhir monoton.

## Metode

Replika vektor inferensi (_clipping_ + agregasi maksimum) divalidasi
terhadap `evaluate_destination` asli pada 201 titik grid dengan
selisih maksimum 0,03 poin. Pengujian _sweep_ dilakukan pada semesta
penuh Opsi A (jarak 0–20 km, harga Rp0–Rp200.000, rating 1,0–5,0):

- Grid kasar: langkah jarak 0,5 km, harga Rp10.000, rating 0,25;
  14.637 titik dan 41.996 perbandingan "satu input diperburuk satu
  langkah".
- Grid halus: langkah jarak 0,25 km, harga Rp5.000, rating 0,1;
  136.161 titik dan 400.160 perbandingan.

## Hasil Mamdani (mesin yang digunakan)

- Grid kasar: 3.713 dari 41.996 perbandingan (8,8%) skornya naik saat
  satu input diperburuk, dengan kenaikan terbesar +2,80 poin. Contoh
  terverifikasi pada mesin asli: jarak 3 km dan rating 4,5
  menghasilkan skor 73,63 pada harga Rp30.000 dan 76,42 pada harga
  Rp40.000; keduanya berlabel Sangat Direkomendasikan.
- Inversi label praktis tidak terjadi: 0 pada grid kasar dan 28 dari
  400.160 perbandingan pada grid halus, semuanya pada pita sempit
  yang sama di sekitar titik silang himpunan.

## Perbandingan prototipe Larsen

Prototipe Larsen (_product_ + _sum_) pada spesifikasi yang sama
menurunkan pelanggaran skor menjadi 71 dari 41.996 perbandingan
(0,2%) pada grid kasar, tetapi kenaikan terburuknya lebih besar
(+3,64 berbanding +2,80) dan inversi labelnya tidak hilang (15 pada
grid kasar, 31 pada grid halus). Larsen juga menyimpang dari
spesifikasi knowledge base yang menjadi sumber kebenaran Opsi A.

## Keputusan

Mamdani dipertahankan karena konsekuennya berupa himpunan bahasa yang
dapat dijelaskan secara kualitatif, sesuai spesifikasi sumber
kebenaran, dan label rekomendasinya stabil; alternatif yang diuji
tidak unggul secara keseluruhan. Keterbatasan yang diakui: skor
tidak dijamin monoton secara lokal di sekitar titik silang himpunan,
sehingga selisih skor yang kecil tidak boleh ditafsirkan sebagai
perbedaan kualitas yang pasti.
