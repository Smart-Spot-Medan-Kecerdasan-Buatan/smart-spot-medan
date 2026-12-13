# Hasil Pengujian Waktu Eksekusi

**Endpoint:** POST /api/recommend
**Body:** `{}` (default: Lapangan Merdeka, budget 50.000, kategori Semua, top_n 5)
**Jumlah kandidat:** 40
**Penguji:** Yuven

## Data

| Percobaan | execution_time_ms | Sumber |
|---|---|---|
| 1 | 680.17 | Swagger UI |
| 2 | 689.91 | Swagger UI |
| 3 | 701.05 | PowerShell |
| 4 | 740.19 | PowerShell |
| 5 | 740.23 | PowerShell |
| 6 | 741.80 | PowerShell |
| 7 | 702.70 | PowerShell |
| 8 | 736.49 | PowerShell |

## Ringkasan (8 percobaan)

- Rata-rata: 716.57 ms
- Minimum: 680.17 ms
- Maksimum: 741.80 ms

## Observasi

- Tidak ada efek pemanasan: request pertama (680 ms) tidak lebih lambat dari request berikutnya.
- Waktu stabil di kisaran 680 sampai 740 ms per request untuk 40 destinasi.
- Dugaan: fuzzy control system dibuat ulang di setiap evaluasi (perlu dikonfirmasi Backend AI).
- Skor rank 1 selalu 84.44 pada semua percobaan (deterministik).