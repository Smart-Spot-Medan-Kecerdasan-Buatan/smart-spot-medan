# Validasi Skor Fuzzy

**Endpoint:** POST /api/recommend | **Penguji:** Yuven

## Hasil

| ID | Pengujian | Hasil | Status |
|---|---|---|---|
| VS-01 | Skor dalam rentang 0 sampai 100 | Min 46.29, maks 84.44 | Pass |
| VS-02 | Hasil terurut dari skor tertinggi ke terendah | Terurut, rank 1 sampai 40 berurutan | Pass |
| VS-03 | Deterministik (input sama, skor sama) | Dua request `{}` menghasilkan 40 pasangan place_id:skor identik | Pass |
| VS-04 | Tempat dekat dan murah cenderung berskor tinggi | Rank 1 sampai 6 semua berjarak <= 1.93 km dan harga <= 10.000 | Pass |
| VS-05 | Skor membedakan tempat yang berbeda | 6 tempat berskor identik 84.44 (kemungkinan saturasi) | Perlu konfirmasi |
| VS-06 | Skor sensitif terhadap jarak | Maha Vihara Maitreya (5.74 km) 83.73 vs Tip Top (0.6 km) 68.68 | Perlu konfirmasi |
| VS-07 | Jarak ekstrem membedakan skor | Jakarta: 3 tempat jarak ~1.400 km, skor sama 52.01 | Perlu konfirmasi |
| VS-08 | Label rekomendasi bervariasi | 36 dari 40 tempat berlabel "Sangat Direkomendasikan" | Perlu konfirmasi |

