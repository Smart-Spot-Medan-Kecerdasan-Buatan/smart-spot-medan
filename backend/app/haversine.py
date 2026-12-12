"""
Modul perhitungan jarak untuk Smart-Spot Medan.

Modul ini menghitung jarak garis lurus di permukaan Bumi (great-circle
distance) antara dua titik koordinat latitude/longitude menggunakan
rumus Haversine. Jarak yang dihasilkan dipakai sebagai salah satu
variabel input Fuzzy Logic, yaitu variabel "jarak".
"""

import math
from pathlib import Path

# Jari-jari rata-rata Bumi dalam kilometer.
EARTH_RADIUS_KM = 6371.0

# Titik awal default: Lapangan Merdeka Medan (latitude, longitude).
# Dipakai jika koordinat GPS pengguna tidak tersedia.
DEFAULT_ORIGIN = (3.5914, 98.6775)


def calculate_haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Menghitung jarak antara dua titik koordinat dengan rumus Haversine.

    Args:
        lat1: Latitude titik pertama dalam derajat desimal.
        lon1: Longitude titik pertama dalam derajat desimal.
        lat2: Latitude titik kedua dalam derajat desimal.
        lon2: Longitude titik kedua dalam derajat desimal.

    Returns:
        Jarak kedua titik dalam kilometer, dibulatkan 2 angka
        di belakang koma.
    """
    # Langkah 1: Konversi latitude kedua titik dari derajat ke radian,
    # karena fungsi trigonometri pada modul math bekerja dalam radian.
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)

    # Langkah 2: Hitung selisih latitude dan longitude,
    # lalu konversi selisih tersebut dari derajat ke radian.
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    # Langkah 3: Hitung nilai "a", yaitu kuadrat setengah panjang
    # tali busur (chord) antara kedua titik pada bola satuan.
    # Faktor cos(phi1) * cos(phi2) mengoreksi menyempitnya jarak
    # antar-garis bujur (longitude) ketika mendekati kutub.
    a = (
        math.sin(delta_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2) ** 2
    )

    # Langkah 4: Batasi nilai "a" pada rentang [0, 1] untuk mencegah
    # error akibat pembulatan floating-point pada titik yang sangat
    # berdekatan atau berlawanan persis (antipodal).
    a = min(1.0, max(0.0, a))

    # Langkah 5: Hitung sudut pusat "c" (dalam radian) antara kedua
    # titik dilihat dari pusat Bumi. Bentuk atan2 dipakai karena
    # stabil secara numerik, termasuk untuk jarak yang sangat kecil.
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    # Langkah 6: Kalikan sudut pusat dengan jari-jari Bumi untuk
    # mendapatkan panjang busur di permukaan Bumi dalam kilometer,
    # lalu bulatkan menjadi 2 angka di belakang koma.
    distance_km = EARTH_RADIUS_KM * c
    return round(distance_km, 2)


if __name__ == "__main__":
    # Blok tes sederhana: membaca daftar destinasi dari CSV, lalu
    # menampilkan jarak setiap tempat dari Lapangan Merdeka Medan.
    import pandas as pd

    # Path CSV relatif terhadap file ini: ../data/destinasi_medan.csv
    # (ditulis berbasis __file__ agar tetap benar dari folder mana pun
    # script ini dijalankan).
    csv_path = (
        Path(__file__).resolve().parent / "../data/destinasi_medan.csv"
    ).resolve()

    if not csv_path.exists():
        print(f"File data tidak ditemukan: {csv_path}")
        print("Pastikan file destinasi_medan.csv sudah ada di folder backend/data/.")
    else:
        df = pd.read_csv(csv_path)

        # Normalisasi nama kolom agar tidak sensitif huruf besar/kecil
        # dan spasi, lalu cari kolom nama, latitude, dan longitude
        # dari beberapa kemungkinan penamaan yang umum dipakai.
        df.columns = [str(col).strip().lower() for col in df.columns]

        def find_column(candidates: list[str]) -> str:
            """Mengembalikan nama kolom pertama yang ditemukan di CSV."""
            for candidate in candidates:
                if candidate in df.columns:
                    return candidate
            raise ValueError(
                f"Kolom {candidates} tidak ditemukan. "
                f"Kolom yang tersedia: {list(df.columns)}"
            )

        name_col = find_column(["place_name", "nama", "name", "nama_destinasi", "destinasi", "tempat"])
        lat_col = find_column(["latitude", "lat"])
        lon_col = find_column(["longitude", "lon", "lng", "long"])

        origin_lat, origin_lon = DEFAULT_ORIGIN
        print(f"Titik awal: Lapangan Merdeka Medan {DEFAULT_ORIGIN}\n")

        results = []
        for _, row in df.iterrows():
            # Lewati baris yang koordinatnya kosong agar tidak error.
            if pd.isna(row[lat_col]) or pd.isna(row[lon_col]):
                continue
            distance = calculate_haversine(
                origin_lat,
                origin_lon,
                float(row[lat_col]),
                float(row[lon_col]),
            )
            results.append((str(row[name_col]), distance))

        # Urutkan dari yang terdekat agar mudah dibaca.
        results.sort(key=lambda item: item[1])

        for index, (name, distance) in enumerate(results, start=1):
            print(f"{index}. {name}: {distance:.2f} km")