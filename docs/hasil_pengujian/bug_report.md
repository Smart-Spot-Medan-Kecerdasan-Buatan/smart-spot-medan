# Bug Report (DRAF)

**Status:** draf dari temuan di validasi_skor.md, uji_skenario_rubik.md, dan edge_cases.md. Belum menggantikan bug_report.md asli. Angka bertanda "lama" harus diukur ulang dengan spesifikasi final.

| ID | Temuan | Sumber | Keterangan |
|---|---|---|---|
| BUG-01 | 7 tempat berskor identik 85,91; urutan ditentukan review_count | VS-05, rubrik | Keterbatasan diketahui (saturasi) |
| BUG-02 | Jarak ekstrem tidak membedakan skor (Jakarta ~1.400 km, skor sama 52,01) | VS-07, EC-23 | Angka lama, jalankan ulang |
| BUG-03 | Skenario malam (S3): rute memuat tempat wisata karena tidak ada aturan "hanya kuliner malam" | rubrik S3 | Pilih: perbaiki spesifikasi atau tambah aturan kuliner malam |
| BUG-04 | Koordinat di luar wilayah diterima tanpa peringatan | EC-08 | Perlu konfirmasi |
| BUG-05 | category tidak dikenal mengembalikan daftar kosong tanpa pesan | EC-09 | Perlu konfirmasi |
| BUG-06 | top_n: 3 membatasi rute, tetapi recommendations tetap 40 | EC-24 | Perlu konfirmasi |
| BUG-07 | Label kurang bervariasi (30 Sangat Direkomendasikan, 10 Dipertimbangkan dari 40) | VS-08 | Perlu konfirmasi |
| BUG-08 | Hanya 1 dari 9 pilihan manual anggota tim cocok dengan 5 peringkat teratas | VS-09 | Keterbatasan; perlu responden lebih banyak |