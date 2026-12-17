# Validasi Skor Fuzzy

**Endpoint:** POST /api/recommend
**Sumber angka:** naskah final Klip 05 (40 destinasi). Baris bertanda "belum diuji ulang" belum punya data pada versi skor terbaru.

## Hasil

| ID | Pengujian | Hasil | Status |
|---|---|---|---|
| VS-01 | Skor dalam rentang 0 sampai 100 | Min 55,00, maks 85,91 | Pass |
| VS-02 | Hasil terurut dari skor tertinggi ke terendah | Skor sama diurutkan dengan review_count | Belum diuji ulang |
| VS-03 | Deterministik (input sama, skor sama) | Input sama menghasilkan skor sama | Pass |
| VS-04 | Tempat dekat dan murah cenderung berskor tinggi | Hasil lama (rank 1 sampai 6 dekat dan murah) | Belum diuji ulang |
| VS-05 | Skor membedakan tempat yang berbeda | 7 tempat berskor identik 85,91 (saturasi) | Keterbatasan diketahui |
| VS-06 | Skor sensitif terhadap jarak | Temuan lama: 5,74 km (83,73) vs 0,6 km (68,68) | Perlu konfirmasi |
| VS-07 | Jarak ekstrem membedakan skor | Temuan lama: Jakarta ~1.400 km, skor sama 52,01 | Perlu konfirmasi |
| VS-08 | Label rekomendasi bervariasi | 30 Sangat Direkomendasikan, 10 Dipertimbangkan dari 40 | Perlu konfirmasi |
| VS-09 | Kesesuaian dengan pilihan manual | 9 pilihan manual anggota tim: hanya 1 cocok dengan 5 peringkat teratas | Keterbatasan diketahui (sampel kecil) |

## Catatan
- Skor menekankan jarak, harga, dan rating; belum tentu sama dengan selera pribadi.
- Evaluasi dengan responden lebih banyak adalah pekerjaan lanjutan.
- Angka lama 84,44 dan 46,29 sudah tidak berlaku.