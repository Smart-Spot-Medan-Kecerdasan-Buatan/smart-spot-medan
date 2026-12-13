"""
Modul pengurutan rute kunjungan untuk Smart-Spot Medan (Modul 3).

Mengikuti alur spesifikasi Tora (docs/spesifikasi_fuzzy.md Bagian 4):
setelah fuzzy_engine memberi priority_score tiap destinasi, modul ini
memilih maksimal top_n kandidat terbaik lalu menyusun urutan kunjungan
dengan Greedy Nearest Neighbor sambil mensimulasikan kendala pengguna:

- waktu: waktu tempuh diestimasi dari jarak Haversine dengan asumsi
  kecepatan rata-rata dalam kota 25 km/jam, ditambah visit_duration
  tiap destinasi; totalnya tidak boleh melebihi available_minutes.
- bujet: akumulasi harga destinasi dalam rute tidak boleh melebihi
  max_budget total (bukan hanya harga per tempat).
- jam buka: bila start_time diberikan, destinasi hanya dikunjungi
  bila masih buka pada jam kedatangan (termasuk tutup lewat tengah
  malam seperti "00:00" atau "02:00").

Kandidat terdekat yang tidak memenuhi kendala dilewati dan kandidat
berikutnya dicoba, sesuai spesifikasi. Seri skor fuzzy saat memilih
top_n dipecahkan oleh review_count tertinggi, lalu jarak terdekat.

Catatan desain (bahan tanya jawab oral):
- Ini varian Travelling Salesman Problem (TSP) jalur terbuka (tanpa
  kembali ke titik awal). TSP eksak NP-hard (n! permutasi), sehingga
  brute force tidak layak untuk 30-50 destinasi real-time. Nearest
  Neighbor O(n^2) cepat dan praktis, tetapi TIDAK dijamin optimal
  global karena keputusannya rakus (greedy) dan lokal.
- Skor fuzzy menentukan tempat mana yang dipilih; Nearest Neighbor
  menentukan urutan kunjungannya. Urutan rute != urutan skor.
- Destinasi <= 0,05 km dari titik awal dikeluarkan karena pengguna
  praktis sudah berada di sana.
"""

from pathlib import Path

try:  # Dijalankan sebagai bagian paket backend.app
    from .haversine import DEFAULT_ORIGIN, calculate_haversine
except ImportError:  # Dijalankan langsung: python route_optimizer.py
    from haversine import DEFAULT_ORIGIN, calculate_haversine

# Radius (km) di sekitar titik awal yang dianggap "sudah di sana".
ORIGIN_EXCLUSION_RADIUS_KM = 0.05

# Asumsi kecepatan rata-rata dalam kota Medan (spesifikasi Tora).
AVERAGE_SPEED_KMH = 25.0


def parse_time_to_minutes(value: str | None) -> int | None:
    """Mengubah jam "HH:MM" menjadi menit sejak tengah malam.

    Mengembalikan None bila value kosong/tidak valid, agar pemanggil
    dapat memperlakukannya sebagai "jam tidak diketahui".
    """
    if not value:
        return None
    try:
        hour_text, minute_text = str(value).strip().split(":")
        hour, minute = int(hour_text), int(minute_text)
    except (ValueError, AttributeError):
        return None
    if not (0 <= hour <= 23 and 0 <= minute <= 59):
        return None
    return hour * 60 + minute


def format_minutes_as_time(total_minutes: float) -> str:
    """Memformat menit sejak tengah malam menjadi "HH:MM" (mod 24 jam)."""
    wrapped = int(round(total_minutes)) % (24 * 60)
    return f"{wrapped // 60:02d}:{wrapped % 60:02d}"


def is_open_at(
    open_time: str | None,
    close_time: str | None,
    at_minutes: float,
) -> bool:
    """Memeriksa apakah tempat buka pada menit tertentu.

    Menangani tutup lewat tengah malam: bila close_time <= open_time
    (mis. buka 17:00 tutup 02:00, atau buka 12:00 tutup 00:00), jam
    operasional dianggap melintasi tengah malam. open_time ==
    close_time dianggap buka 24 jam. Jam yang tidak diketahui (None)
    dianggap buka agar data lama tanpa kolom jam tetap terpakai.
    """
    open_minutes = parse_time_to_minutes(open_time)
    close_minutes = parse_time_to_minutes(close_time)
    if open_minutes is None or close_minutes is None:
        return True
    if open_minutes == close_minutes:
        return True  # buka 24 jam

    at = at_minutes % (24 * 60)
    if close_minutes > open_minutes:
        return open_minutes <= at < close_minutes
    # Melintasi tengah malam, mis. 17:00-02:00 atau 12:00-00:00.
    return at >= open_minutes or at < close_minutes


def optimize_route(
    origin: tuple[float, float],
    destinations: list[dict],
    top_n: int = 5,
    available_minutes: int | None = None,
    max_budget: float | None = None,
    start_time: str | None = None,
) -> dict:
    """
    Memilih destinasi terbaik dan menyusun urutan rute kunjungannya.

    Tahapan:
        1. Buang destinasi yang berjarak <= 0,05 km dari origin.
        2. Urutkan kandidat dengan kunci (-fuzzy_score, -review_count,
           distance_from_origin_km), ambil maksimal top_n terbaik.
        3. Susun urutan Nearest Neighbor dari origin sambil
           mensimulasikan waktu tempuh (25 km/jam) + visit_duration,
           akumulasi biaya, dan jam buka saat kedatangan. Kandidat
           terdekat yang melanggar kendala dilewati; kandidat
           berikutnya dicoba sampai tidak ada yang layak.

    Args:
        origin: (latitude, longitude) titik awal pengguna.
        destinations: Dict destinasi hasil penilaian fuzzy; wajib
            punya "latitude", "longitude", "fuzzy_score". Kunci
            "review_count", "price", "visit_duration", "open_time",
            "close_time" dipakai bila tersedia; kunci lain diteruskan.
        top_n: Jumlah maksimum destinasi yang dikunjungi.
        available_minutes: Batas total waktu (tempuh + kunjungan)
            dalam menit; None = tanpa batas waktu.
        max_budget: Batas total biaya seluruh rute dalam Rupiah;
            None = tanpa batas bujet.
        start_time: Jam mulai "HH:MM" untuk memeriksa jam buka saat
            kedatangan; None = jam buka tidak diperiksa di rute
            (penyaringan awal dilakukan lapisan API).

    Returns:
        Dict berisi "route" (tiap item ditambah visit_order,
        leg_distance_km, cumulative_distance_km, travel_time_minutes,
        dan arrival_time/departure_time bila start_time diberikan),
        "total_distance_km", "total_estimated_cost",
        "total_travel_time_minutes", "total_visit_duration_minutes",
        "total_estimated_time_minutes", "remaining_budget",
        "remaining_minutes", "excluded_at_origin", dan
        "skipped_due_constraints" (kandidat top_n yang tidak muat
        dalam kendala waktu/bujet/jam buka, beserta alasannya).
    """
    if top_n < 1:
        raise ValueError("top_n harus minimal 1.")
    if available_minutes is not None and available_minutes < 1:
        raise ValueError("available_minutes harus minimal 1 bila diisi.")
    if max_budget is not None and max_budget < 0:
        raise ValueError("max_budget tidak boleh negatif.")

    origin_lat, origin_lon = float(origin[0]), float(origin[1])
    start_minutes = parse_time_to_minutes(start_time)
    if start_time is not None and start_minutes is None:
        raise ValueError(f"start_time tidak valid (format HH:MM): {start_time!r}")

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
        item = dict(dest)
        item.setdefault("distance_from_origin_km", distance_from_origin)
        if distance_from_origin <= ORIGIN_EXCLUSION_RADIUS_KM:
            excluded.append(item)
        else:
            candidates.append(item)

    # Tahap 2: ambil top_n terbaik. Seri skor dipecahkan review_count
    # tertinggi (spesifikasi Tora), lalu jarak dari titik awal.
    candidates.sort(
        key=lambda dest: (
            -float(dest.get("fuzzy_score", 0.0)),
            -int(dest.get("review_count") or 0),
            float(dest["distance_from_origin_km"]),
        )
    )
    remaining = candidates[:top_n]

    # Tahap 3: Nearest Neighbor + simulasi kendala waktu/bujet/jam buka.
    route: list[dict] = []
    skipped: list[dict] = []
    current_lat, current_lon = origin_lat, origin_lon
    cumulative_distance = 0.0
    elapsed_minutes = 0.0
    total_travel_minutes = 0.0
    total_visit_minutes = 0.0
    total_cost = 0.0

    while remaining:
        # Urutkan kandidat tersisa dari yang terdekat dari posisi
        # saat ini; seri jarak dipecahkan skor lalu review_count.
        def neighbor_key(dest: dict) -> tuple[float, float, int]:
            leg = calculate_haversine(
                current_lat,
                current_lon,
                float(dest["latitude"]),
                float(dest["longitude"]),
            )
            return (
                leg,
                -float(dest.get("fuzzy_score", 0.0)),
                -int(dest.get("review_count") or 0),
            )

        ordered = sorted(remaining, key=neighbor_key)

        chosen = None
        chosen_leg_km = 0.0
        chosen_travel_minutes = 0.0
        infeasible_reasons: dict[int, str] = {}

        for dest in ordered:
            leg_km = calculate_haversine(
                current_lat,
                current_lon,
                float(dest["latitude"]),
                float(dest["longitude"]),
            )
            travel_minutes = leg_km / AVERAGE_SPEED_KMH * 60
            visit_minutes = float(dest.get("visit_duration") or 0)
            price = float(dest.get("price") or 0)

            if (
                available_minutes is not None
                and elapsed_minutes + travel_minutes + visit_minutes
                > available_minutes + 1e-9
            ):
                infeasible_reasons[id(dest)] = (
                    "melebihi available_minutes "
                    f"({elapsed_minutes + travel_minutes + visit_minutes:.1f} "
                    f"> {available_minutes} menit)"
                )
                continue
            if max_budget is not None and total_cost + price > max_budget + 1e-9:
                infeasible_reasons[id(dest)] = (
                    "melebihi max_budget total "
                    f"(Rp{total_cost + price:,.0f} > Rp{max_budget:,.0f})"
                )
                continue
            if start_minutes is not None and not is_open_at(
                dest.get("open_time"),
                dest.get("close_time"),
                start_minutes + elapsed_minutes + travel_minutes,
            ):
                infeasible_reasons[id(dest)] = (
                    "sudah tutup saat tiba "
                    f"({format_minutes_as_time(start_minutes + elapsed_minutes + travel_minutes)})"
                )
                continue

            chosen = dest
            chosen_leg_km = leg_km
            chosen_travel_minutes = travel_minutes
            break

        if chosen is None:
            # Tidak ada kandidat tersisa yang memenuhi kendala.
            for dest in ordered:
                skipped.append(
                    {**dest, "skip_reason": infeasible_reasons.get(id(dest), "tidak memenuhi kendala")}
                )
            break

        remaining.remove(chosen)
        visit_minutes = float(chosen.get("visit_duration") or 0)
        price = float(chosen.get("price") or 0)

        cumulative_distance = round(cumulative_distance + chosen_leg_km, 2)
        elapsed_minutes += chosen_travel_minutes + visit_minutes
        total_travel_minutes += chosen_travel_minutes
        total_visit_minutes += visit_minutes
        total_cost += price

        chosen["visit_order"] = len(route) + 1
        chosen["leg_distance_km"] = chosen_leg_km
        chosen["cumulative_distance_km"] = cumulative_distance
        chosen["travel_time_minutes"] = round(chosen_travel_minutes, 2)
        if start_minutes is not None:
            arrival = start_minutes + elapsed_minutes - visit_minutes
            chosen["arrival_time"] = format_minutes_as_time(arrival)
            chosen["departure_time"] = format_minutes_as_time(
                start_minutes + elapsed_minutes
            )
        route.append(chosen)

        current_lat = float(chosen["latitude"])
        current_lon = float(chosen["longitude"])

    return {
        "route": route,
        "total_distance_km": cumulative_distance,
        "total_estimated_cost": round(total_cost, 2),
        "total_travel_time_minutes": round(total_travel_minutes, 2),
        "total_visit_duration_minutes": round(total_visit_minutes, 2),
        "total_estimated_time_minutes": round(elapsed_minutes, 2),
        "remaining_budget": (
            round(max_budget - total_cost, 2) if max_budget is not None else None
        ),
        "remaining_minutes": (
            round(available_minutes - elapsed_minutes, 2)
            if available_minutes is not None
            else None
        ),
        "excluded_at_origin": excluded,
        "skipped_due_constraints": skipped,
    }


if __name__ == "__main__":
    # Blok tes end-to-end: haversine + fuzzy (spesifikasi Tora) +
    # rute Nearest Neighbor berkendala pada data CSV 40 destinasi.
    # Skenario normal spesifikasi: mulai 13:00, 180 menit, Rp150.000.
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
        destinations.append(
            {
                "place_id": int(row["place_id"]),
                "place_name": str(row["place_name"]),
                "category": str(row["category"]),
                "latitude": float(row["latitude"]),
                "longitude": float(row["longitude"]),
                "price": float(row["price"]),
                "rating": float(row["rating"]),
                "review_count": int(row["review_count"]),
                "open_time": str(row["open_time"]),
                "close_time": str(row["close_time"]),
                "visit_duration": int(row["visit_duration"]),
                "distance_from_origin_km": distance,
                **evaluate_destination(distance, float(row["price"]), float(row["rating"])),
            }
        )

    outcome = optimize_route(
        DEFAULT_ORIGIN,
        destinations,
        top_n=5,
        available_minutes=180,
        max_budget=150_000,
        start_time="13:00",
    )

    print(f"Titik awal: Lapangan Merdeka Medan {DEFAULT_ORIGIN}")
    print("Skenario normal: mulai 13:00, tersedia 180 menit, bujet Rp150.000")
    for dest in outcome["excluded_at_origin"]:
        print(f"(dikeluarkan, <= 0,05 km dari titik awal: {dest['place_name']})")
    print("\nUrutan rute kunjungan (Nearest Neighbor berkendala):")
    for dest in outcome["route"]:
        print(
            f"{dest['visit_order']}. {dest['place_name']} ({dest['category']}) | "
            f"tiba {dest.get('arrival_time', '-')} | kaki rute "
            f"{dest['leg_distance_km']:.2f} km ({dest['travel_time_minutes']:.1f} mnt) | "
            f"kunjungan {dest['visit_duration']} mnt | skor {dest['fuzzy_score']:.2f} | "
            f"{dest['recommendation_label']}"
        )
    for dest in outcome["skipped_due_constraints"]:
        print(f"(dilewati: {dest['place_name']} - {dest['skip_reason']})")
    print(
        f"\nTotal jarak {outcome['total_distance_km']:.2f} km | "
        f"total waktu {outcome['total_estimated_time_minutes']:.1f} menit "
        f"(sisa {outcome['remaining_minutes']:.1f}) | "
        f"total biaya Rp{outcome['total_estimated_cost']:,.0f} "
        f"(sisa Rp{outcome['remaining_budget']:,.0f})"
    )
