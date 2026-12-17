# Hasil Uji Kasus Batas

**Endpoint:** POST /api/recommend | **Penguji:** Yuven

| ID | Input | Diharapkan | Aktual | HTTP | Status |
|---|---|---|---|---|---|
| EC-01 | max_budget: 0 | Hanya tempat gratis | 10 kandidat | 200 | Pass |
| EC-02 | max_budget: -1000 | Ditolak | Ditolak | 422 | Pass |
| EC-03 | max_budget: 100000000 | Semua tempat | 40 kandidat | 200 | Pass |
| EC-04 | top_n: 0 | Ditolak | Ditolak | 422 | Pass |
| EC-05 | top_n: -1 | Ditolak | Ditolak | 422 | Pass |
| EC-06 | top_n: 100 | Ditolak atau dibatasi | Ditolak | 422 | Pass |
| EC-07 | origin_lat: 200 | Ditolak | Ditolak | 422 | Pass |
| EC-08 | Koordinat Jakarta | Ditolak atau ada peringatan | 40 hasil, tanpa peringatan | 200 | Perlu konfirmasi |
| EC-09 | category: "xyz" | Pesan atau error | Daftar kosong, tanpa pesan | 200 | Perlu konfirmasi |
| EC-10 | category: "" | Ditolak atau dianggap "Semua" | Dianggap "Semua" (40 hasil) | 200 | Pass (dokumentasikan) |
| EC-11 | category: "wisata" | Tidak peka huruf besar/kecil | 20 hasil | 200 | Pass |
| EC-12 | max_budget: "abc" | Ditolak | Ditolak | 422 | Pass |
| EC-13 | top_n: 10 | Diterima | Rute 10 titik | 200 | Pass |
| EC-14 | top_n: 11 sampai 20 | Ditolak atau dibatasi | Semua ditolak | 422 | Pass (batas = 10) |
| EC-15 | top_n: 40 | Sesuai jumlah dataset | Ditolak | 422 | Perlu konfirmasi (konsisten dengan batas 10 di EC-14; tutup jika spesifikasi menetapkan batas 10) |
| EC-16 | top_n: 41 | Ditolak | Ditolak | 422 | Pass |
| EC-17 | max_budget: 1 | Hanya tempat gratis | 10 kandidat | 200 | Pass |
| EC-18 | category: "Kuliner" | Hanya kuliner | 20 kandidat | 200 | Pass |
| EC-19 | origin_lon: 181 | Ditolak | Ditolak | 422 | Pass |
| EC-20 | origin_lat: -90 | Diterima (batas valid) | Diterima | 200 | Pass |
| EC-21 | top_n: "abc" | Ditolak | Ditolak | 422 | Pass |
| EC-22 | JSON rusak | Ditolak | Ditolak | 422 | Pass |
| EC-23 | Jakarta, cek skor | Skor lebih rendah atau peringatan | Angka lama (skor 52,01, label "Cukup Direkomendasikan") dari sebelum pembaruan skor dan sudah usang. Belum diukur ulang dengan spesifikasi final | 200 | Perlu konfirmasi |
| EC-24 | top_n: 3 | Rute 3 titik | Rute 3 titik, recommendations tetap 40 | 200 | Pass (recommendations perlu konfirmasi) |
| EC-25 | max_budget: 20000 | Harga <= 20.000 | 18 kandidat, harga tertinggi 20.000 | 200 | Pass |

## Kesimpulan

- Rentang valid `top_n` adalah 1 sampai 10.
- Filter budget bersifat inklusif (<=).
- Filter kategori tidak peka huruf besar/kecil; Wisata (20) + Kuliner (20) = 40.
- Ringkasan: 21 dari 25 kasus lulus. Empat sisanya (EC-08, EC-09, EC-15, EC-23) menunggu keputusan perbaikan.