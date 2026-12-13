# Laporan Temuan untuk Backend AI

| No | Temuan | Dampak | Usulan |
|---|---|---|---|
| 1 | `uvicorn app.main:app --reload` gagal: `ModuleNotFoundError: No module named 'fuzzy_engine'` (main.py baris 32) | Server tidak jalan sesuai panduan | Ubah import ke `from app.fuzzy_engine import ...` (juga haversine dan route_optimizer) |
| 2 | `scipy` tidak ada di requirements.txt, server gagal start | Instalasi dari nol gagal | Tambahkan `scipy` ke requirements.txt dan sebutkan versi Python |
| 3 | `top_n` hanya membatasi `optimized_route`; `recommendations` selalu 40 item | UI Axel bisa menampilkan 40 kartu | Dokumentasikan di kontrak API atau potong sesuai `top_n` |
| 4 | `top_n` valid hanya 1 sampai 10, tidak tertulis di kontrak | Pengguna memicu 422 | Dokumentasikan; Axel batasi input 1 sampai 10 |
| 5 | Kategori tidak dikenal mengembalikan daftar kosong tanpa pesan | Pengguna bingung | Tambah pesan atau daftar kategori valid |
| 6 | Titik asal di luar Medan (Jakarta) tidak diberi peringatan | Hasil tidak bermakna | Tambah field `warning` atau validasi area |
| 7 | Skor identik untuk banyak tempat (84.44 pada 6 tempat; 52.01 pada jarak ekstrem) | Urutan tidak bermakna | Cek saturasi kurva bersama Tora |
| 8 | 36 dari 40 tempat berlabel "Sangat Direkomendasikan" | Label tidak membedakan | Tinjau ambang label |
| 9 | Performa: rata-rata 716.57 ms (40 kandidat), 321 ms (18 kandidat), naik linear | Lambat untuk UI interaktif | Cek apakah fuzzy system dibuat ulang tiap evaluasi |