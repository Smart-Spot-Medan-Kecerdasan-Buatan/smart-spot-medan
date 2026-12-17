# Hasil Pengujian Waktu Eksekusi

**Endpoint:** POST /api/recommend
Angka waktu harus selalu dibaca bersama mesin pengujiannya.

## Laptop tim: 40 kandidat, Body `{}`, 8 percobaan
- Rata-rata: 716,57 ms
- Minimum: 680,17 ms
- Maksimum: 741,80 ms
- Tidak ada efek pemanasan.

## Sandbox: 10 request per skenario, localhost
| Skenario | Kandidat | Rata-rata server (ms) | Min | Maks | Rata-rata end-to-end (ms) |
|---|---|---|---|---|---|
| S1 | 36 | 448,6 | 383,6 | 499,9 | 455,3 |
| S2 (tanpa jam mulai) | 18 | 212,7 | 169,1 | 294,7 | 216,6 |
| S3 | 15 | 164,1 | 134,7 | 179,2 | 168,1 |

## Keterbatasan
- Waktu bergantung pada jumlah kandidat dan mesin; kedua tabel tidak boleh dibandingkan langsung.
- Dugaan (fuzzy control system dibuat ulang tiap evaluasi) belum dikonfirmasi Backend AI.