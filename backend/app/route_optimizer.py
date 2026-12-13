"""
Modul pengurutan rute kunjungan untuk Smart-Spot Medan (Modul 3).

Setelah fuzzy_engine memberi skor kelayakan tiap destinasi, modul ini
memilih destinasi terbaik lalu menyusunnya menjadi urutan kunjungan
yang efisien memakai heuristik Greedy / Nearest Neighbor: dari posisi
saat ini, selalu kunjungi destinasi belum-terkunjungi yang paling
dekat (jarak Haversine), lalu ulangi dari titik itu sampai habis.

Catatan desain (bahan tanya jawab oral):
- Ini varian masalah Travelling Salesman Problem (TSP) tanpa kembali
  ke titik awal (open path). TSP eksak bersifat NP-hard: jumlah
  permutasi n destinasi adalah n!, sehingga brute force tidak layak
  untuk n = 30-50 dan tidak cocok untuk aplikasi real-time.
  Nearest Neighbor berjalan O(n^2) dan memberi rute yang baik secara
  praktis, tetapi TIDAK dijamin optimal global karena keputusannya
  rakus (greedy) dan lokal.
- Pemilihan destinasi dan pengurutan rute adalah dua tahap berbeda:
  fuzzy_score menentukan destinasi mana yang layak dikunjungi
  (diambil top_n tertinggi), sedangkan Nearest Neighbor menentukan
  urutan kunjungannya berdasarkan jarak antar-titik. Karena itu
  urutan rute tidak sama dengan urutan skor.
- Destinasi yang berjarak <= 0,05 km (50 meter) dari titik awal
  dikeluarkan, karena pengguna praktis sudah berada di sana; ini
  mencegah titik awal sendiri (mis. Lapangan Merdeka) ikut
  direkomendasikan sebagai tujuan.
- Seri (tie) jarak saat memilih tetangga terdekat dipecahkan oleh
  fuzzy_score yang lebih tinggi, supaya tempat yang lebih layak
  didahulukan.
"""

from pathlib import Path

try:  # Dijalankan sebagai bagian paket backend.app
    from .haversine import DEFAULT_ORIGIN, calculate_haversine
except ImportError:  # Dijalankan langsung: python route_optimizer.py
    from haversine import DEFAULT_ORIGIN, calculate_haversine

# Radius (km) di sekitar titik awal yang dianggap "sudah di sana".
ORIGIN_EXCLUSION_RADIUS_KM = 0.05


def optimize_route(
    origin: tuple[float, float],
    destinations: list[dict],
    top_n: int = 5,
) -> dict:
    """
    Memilih destinasi terbaik dan menyusun urutan rute kunjungannya.

    Tahapan:
        1. Buang destinasi yang berjarak <= 0,05 km dari origin.
        2. Urutkan kandidat berdasarkan fuzzy_score tertinggi, lalu
           ambil maksimal top_n destinasi terbaik.
        3. Susun urutan kunjungan dengan Nearest Neighbor dari origin,
           menghitung jarak tiap kaki rute dan total jarak tempuh.

    Args:
        origin: (latitude, longitude) titik awal pengguna, mis.
            DEFAULT_ORIGIN (Lapangan Merdeka Medan) atau GPS pengguna.
        destinations: Daftar dict destinasi hasil penilaian fuzzy.
            Setiap dict wajib punya kunci "latitude", "longitude",
            dan "fuzzy_score"; kunci lain (place_id, place_name,
            category, price, rating, recommendation_label, dst.)
            diteruskan apa adanya ke hasil rute.
        top_n: Jumlah maksimum destinasi yang dikunjungi.

    Returns:
        Dict berisi:
        - "route": daftar destinasi terurut kunjungan; tiap item
          adalah salinan dict masukan ditambah "visit_order" (mulai
          1), "leg_distance_km" (jarak dari titik sebelumnya), dan
          "cumulative_distance_km" (total jarak sampai titik ini).
        - "total_distance_km": total jarak tempuh rute, 2 desimal.
        - "excluded_at_origin": destinasi yang dikeluarkan karena
          berada <= 0,05 km dari titik awal.
    """
    if top_n < 1:
        raise ValueError("top_n harus minimal 1.")

    origin_lat, origin_lon = float(origin[0]), float(origin[1])

    # Tahap 1: pisahkan destinasi yang praktis berada di titik awal.
    candidates: list[dict] = []
    excluded: list[dict] = []
    for dest in destinations:
        try:
            dest_lat = float(dest["latitude"])
            dest_lon = float(dest["longitude"])
        except (KeyError, TypeError, ValueError) as exc:
            raise ValueError(
                "Setiap destinasi wajib memiliki latitude dan "
                f"longitude yang valid: {dest!r}"
            ) from exc

        distance_from_origin = calculate_haversine(
            origin_lat, origin_lon, dest_lat, dest_lon
        )
        if distance_from_origin <= ORIGIN_EXCLUSION_RADIUS_KM:
            excluded.append(dict(dest))
        else:
            candidates.append(dict(dest))

    # Tahap 2: ambil top_n destinasi dengan fuzzy_score tertinggi.
    # Jika skor seri, yang lebih dekat dari titik awal didahulukan.
    def selection_key(dest: dict) -> tuple[float, float]:
        distance_from_origin = calculate_haversine(
            origin_lat,
            origin_lon,
            float(dest["latitude"]),
            float(dest["longitude"]),
        )
        return (-float(dest.get("fuzzy_score", 0.0)), distance_from_origin)

    candidates.sort(key=selection_key)
    remaining = candidates[:top_n]

    # Tahap 3: Nearest Neighbor. Dari posisi saat ini, selalu pilih
    # destinasi belum-terkunjungi yang paling dekat; posisi saat ini
    # lalu berpindah ke destinasi tersebut. Ulangi sampai habis.
    route: list[dict] = []
    current_lat, current_lon = origin_lat, origin_lon
    cumulative = 0.0

    while remaining:
        def neighbor_key(dest: dict) -> tuple[float, float]:
            leg = calculate_haversine(
                current_lat,
                current_lon,
                float(dest["latitude"]),
                float(dest["longitude"]),
            )
            # Jarak terkecil menang; seri dipecahkan skor tertinggi.
            return (leg, -float(dest.get("fuzzy_score", 0.0)))

        nearest = min(remaining, key=neighbor_key)
        leg_km = calculate_haversine(
            current_lat,
            current_lon,
            float(nearest["latitude"]),
            float(nearest["longitude"]),
        )
        remaining.remove(nearest)
        cumulative = round(cumulative + leg_km, 2)

        nearest["visit_order"] = len(route) + 1
        nearest["leg_distance_km"] = leg_km
        nearest["cumulative_distance_km"] = cumulative
        route.append(nearest)

        current_lat = float(nearest["latitude"])
        current_lon = float(nearest["longitude"])

    return {
        "route": route,
        "total_distance_km": cumulative,
        "excluded_at_origin": excluded,
    }


if __name__ == "__main__":
    # Blok tes end-to-end: menggabungkan haversine.py (jarak dari
    # titik awal), fuzzy_engine.py (skor kelayakan), dan modul ini
    # (pemilihan top_n + urutan rute Nearest Neighbor) pada data CSV.
    import pandas as pd

    try:
        from .fuzzy_engine import evaluate_destination
    except ImportError:
        from fuzzy_engine import evaluate_destination

    csv_path = (
        Path(__file__).resolve().parent / "../data/destinasi_medan.csv"
    ).resolve()

    if not csv_path.exists():
        raise SystemExit(
            f"File data tidak ditemukan: {csv_path}\n"
            "Pastikan file destinasi_medan.csv sudah ada di folder backend/data/."
        )

    df = pd.read_csv(csv_path)

    # Nilai setiap destinasi: jarak Haversine dari Lapangan Merdeka,
    # lalu skor fuzzy dari jarak, harga, dan rating.
    destinations = []
    for _, row in df.iterrows():
        if pd.isna(row["latitude"]) or pd.isna(row["longitude"]):
            continue
        if pd.isna(row["price"]) or pd.isna(row["rating"]):
            continue

        distance = calculate_haversine(
            DEFAULT_ORIGIN[0],
            DEFAULT_ORIGIN[1],
            float(row["latitude"]),
            float(row["longitude"]),
        )
        evaluation = evaluate_destination(
            distance_km=distance,
            price=float(row["price"]),
            rating=float(row["rating"]),
        )
        destinations.append(
            {
                "place_id": int(row["place_id"]),
                "place_name": str(row["place_name"]),
                "category": str(row["category"]),
                "latitude": float(row["latitude"]),
                "longitude": float(row["longitude"]),
                "price": float(row["price"]),
                "rating": float(row["rating"]),
                "distance_from_origin_km": distance,
                **evaluation,
            }
        )

    outcome = optimize_route(DEFAULT_ORIGIN, destinations, top_n=5)

    print(f"Titik awal: Lapangan Merdeka Medan {DEFAULT_ORIGIN}")
    for dest in outcome["excluded_at_origin"]:
        print(
            f"(dikeluarkan, <= 0,05 km dari titik awal: "
            f"{dest['place_name']})"
        )
    print("\nUrutan rute kunjungan (Nearest Neighbor):")
    for dest in outcome["route"]:
        print(
            f"{dest['visit_order']}. {dest['place_name']} "
            f"({dest['category']}) | kaki rute "
            f"{dest['leg_distance_km']:.2f} km | kumulatif "
            f"{dest['cumulative_distance_km']:.2f} km | skor fuzzy "
            f"{dest['fuzzy_score']:.2f} | {dest['recommendation_label']}"
        )
    print(f"\nTotal jarak tempuh: {outcome['total_distance_km']:.2f} km")