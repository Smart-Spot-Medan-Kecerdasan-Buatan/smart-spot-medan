"""
Mesin inferensi Fuzzy Logic (Mamdani) untuk Smart-Spot Medan.

Implementasi ini mengikuti 100% spesifikasi Knowledge Base Tora pada
docs/spesifikasi_fuzzy.md (keputusan Opsi A hasil audit integrasi):
semesta, batas himpunan keanggotaan, nama label, dan matriks 27
aturan IF-THEN sama persis dengan dokumen tersebut.

Variabel input:
    1. distance (jarak, km, semesta 0-20)      : Dekat, Sedang, Jauh
    2. price    (harga, Rupiah, 0-200.000)     : Murah, Sedang, Mahal
    3. rating   (skala 1,0-5,0)                : Rendah, Cukup, Tinggi

Output priority_score (0-100):
    Tidak Direkomendasikan (Rendah), Dipertimbangkan (Sedang),
    Sangat Direkomendasikan (Tinggi).

Alur inferensi Mamdani:
    fuzzification -> evaluasi 27 aturan IF-THEN (AND = min)
    -> implikasi (clipping himpunan output) -> agregasi (max)
    -> defuzzifikasi Centroid menjadi satu angka skor pasti.

Catatan kejujuran desain: konsekuen aturan bersifat monoton terhadap
kualitas input, tetapi skor hasil clipping/max tidak dijamin monoton
di sekitar titik silang himpunan (lihat docs/audit_monotonisitas_opsi_a.md).
"""

import math
from pathlib import Path

import numpy as np
import skfuzzy as fuzz
from skfuzzy import control as ctrl

try:
    # Berjalan sebagai bagian dari package (mis. diimpor FastAPI).
    from .haversine import DEFAULT_ORIGIN, calculate_haversine
except ImportError:
    # Berjalan langsung sebagai script: python fuzzy_engine.py
    from haversine import DEFAULT_ORIGIN, calculate_haversine


# ----------------------------------------------------------------------
# Semesta (universe of discourse) sesuai spesifikasi Tora.
# Nilai input di luar batas ini akan di-clamp, bukan menimbulkan error.
# ----------------------------------------------------------------------
DISTANCE_RANGE = (0.0, 20.0)        # km
PRICE_RANGE = (0.0, 200_000.0)      # Rupiah
RATING_RANGE = (1.0, 5.0)           # skala rating
SCORE_RANGE = (0.0, 100.0)          # priority_score

# Parameter fungsi keanggotaan persis spesifikasi Tora.
# Format: nama himpunan -> (jenis kurva, parameter kurva).
DISTANCE_MF_PARAMS = {
    "Dekat": ("trap", [0, 0, 2.0, 4.0]),
    "Sedang": ("tri", [2.5, 5.5, 8.5]),
    "Jauh": ("trap", [7.0, 10.0, 20.0, 20.0]),
}

PRICE_MF_PARAMS = {
    "Murah": ("trap", [0, 0, 15_000, 30_000]),
    "Sedang": ("tri", [20_000, 50_000, 80_000]),
    "Mahal": ("trap", [65_000, 90_000, 200_000, 200_000]),
}

RATING_MF_PARAMS = {
    "Rendah": ("trap", [1.0, 1.0, 3.0, 3.6]),
    "Cukup": ("tri", [3.3, 3.9, 4.4]),
    "Tinggi": ("trap", [4.1, 4.5, 5.0, 5.0]),
}

OUTPUT_MF_PARAMS = {
    "Tidak Direkomendasikan": ("trap", [0, 0, 25, 45]),
    "Dipertimbangkan": ("tri", [35, 55, 75]),
    "Sangat Direkomendasikan": ("trap", [65, 80, 100, 100]),
}

# Matriks 27 aturan IF-THEN persis spesifikasi Tora:
# (distance, price, rating) -> priority_score.
# Perhatikan aturan #6 (Dekat, Sedang, Rendah -> Rendah) dan #12
# (Sedang, Murah, Rendah -> Rendah): rating Rendah diperlakukan lebih
# keras daripada skema poin sederhana, sesuai matriks Tora.
RULE_MATRIX = [
    ("Dekat", "Murah", "Tinggi", "Sangat Direkomendasikan"),   # 1
    ("Dekat", "Murah", "Cukup", "Sangat Direkomendasikan"),    # 2
    ("Dekat", "Murah", "Rendah", "Dipertimbangkan"),          # 3
    ("Dekat", "Sedang", "Tinggi", "Sangat Direkomendasikan"),  # 4
    ("Dekat", "Sedang", "Cukup", "Dipertimbangkan"),          # 5
    ("Dekat", "Sedang", "Rendah", "Tidak Direkomendasikan"),   # 6
    ("Dekat", "Mahal", "Tinggi", "Dipertimbangkan"),          # 7
    ("Dekat", "Mahal", "Cukup", "Dipertimbangkan"),           # 8
    ("Dekat", "Mahal", "Rendah", "Tidak Direkomendasikan"),    # 9
    ("Sedang", "Murah", "Tinggi", "Sangat Direkomendasikan"),  # 10
    ("Sedang", "Murah", "Cukup", "Dipertimbangkan"),          # 11
    ("Sedang", "Murah", "Rendah", "Tidak Direkomendasikan"),   # 12
    ("Sedang", "Sedang", "Tinggi", "Dipertimbangkan"),        # 13
    ("Sedang", "Sedang", "Cukup", "Dipertimbangkan"),         # 14
    ("Sedang", "Sedang", "Rendah", "Tidak Direkomendasikan"),  # 15
    ("Sedang", "Mahal", "Tinggi", "Dipertimbangkan"),         # 16
    ("Sedang", "Mahal", "Cukup", "Tidak Direkomendasikan"),    # 17
    ("Sedang", "Mahal", "Rendah", "Tidak Direkomendasikan"),   # 18
    ("Jauh", "Murah", "Tinggi", "Dipertimbangkan"),           # 19
    ("Jauh", "Murah", "Cukup", "Dipertimbangkan"),            # 20
    ("Jauh", "Murah", "Rendah", "Tidak Direkomendasikan"),     # 21
    ("Jauh", "Sedang", "Tinggi", "Dipertimbangkan"),          # 22
    ("Jauh", "Sedang", "Cukup", "Tidak Direkomendasikan"),     # 23
    ("Jauh", "Sedang", "Rendah", "Tidak Direkomendasikan"),    # 24
    ("Jauh", "Mahal", "Tinggi", "Tidak Direkomendasikan"),     # 25
    ("Jauh", "Mahal", "Cukup", "Tidak Direkomendasikan"),      # 26
    ("Jauh", "Mahal", "Rendah", "Tidak Direkomendasikan"),     # 27
]


def _apply_membership(kind: str, params: list, universe: np.ndarray) -> np.ndarray:
    """Membuat kurva keanggotaan segitiga/trapesium pada sebuah semesta."""
    if kind == "trap":
        return fuzz.trapmf(universe, params)
    return fuzz.trimf(universe, params)


def _membership_degree(kind: str, params: list, value: float) -> float:
    """Menghitung derajat keanggotaan satu nilai crisp pada satu himpunan."""
    return float(_apply_membership(kind, params, np.array([value], dtype=float))[0])


def _build_control_system() -> ctrl.ControlSystem:
    """Membangun variabel fuzzy, fungsi keanggotaan, dan 27 aturan."""
    # Semesta dibuat dengan linspace agar titik ujungnya persis
    # (0, 20, 200.000, 5,0, 100) sehingga nilai batas tidak error.
    # Resolusi: jarak 0,01 km; harga Rp100; rating 0,01; skor 0,1.
    distance = ctrl.Antecedent(np.linspace(*DISTANCE_RANGE, 2001), "distance")
    price = ctrl.Antecedent(np.linspace(*PRICE_RANGE, 2001), "price")
    rating = ctrl.Antecedent(np.linspace(*RATING_RANGE, 401), "rating")
    priority_score = ctrl.Consequent(
        np.linspace(*SCORE_RANGE, 1001),
        "priority_score",
        defuzzify_method="centroid",
    )

    for name, (kind, params) in DISTANCE_MF_PARAMS.items():
        distance[name] = _apply_membership(kind, params, distance.universe)
    for name, (kind, params) in PRICE_MF_PARAMS.items():
        price[name] = _apply_membership(kind, params, price.universe)
    for name, (kind, params) in RATING_MF_PARAMS.items():
        rating[name] = _apply_membership(kind, params, rating.universe)
    for name, (kind, params) in OUTPUT_MF_PARAMS.items():
        priority_score[name] = _apply_membership(
            kind, params, priority_score.universe
        )

    rules = [
        ctrl.Rule(
            distance[distance_name] & price[price_name] & rating[rating_name],
            priority_score[consequent],
        )
        for distance_name, price_name, rating_name, consequent in RULE_MATRIX
    ]
    return ctrl.ControlSystem(rules)


# Sistem kontrol dibangun sekali saat modul diimpor. Simulasi baru
# dibuat pada setiap pemanggilan evaluate_destination agar aman
# dipakai berulang (termasuk dari API) tanpa sisa state input lama.
_CONTROL_SYSTEM = _build_control_system()


def _clamp(value: float, bounds: tuple[float, float], name: str) -> float:
    """Membatasi nilai ke dalam semesta variabelnya (clamping)."""
    value = float(value)
    if math.isnan(value):
        raise ValueError(f"Nilai {name} tidak boleh NaN.")
    low, high = bounds
    return min(max(value, low), high)


def _classify_price(clamped_price: float) -> str:
    """Label kategori harga: Murah, Sedang, atau Mahal.

    Dipilih dari himpunan harga berderajat keanggotaan tertinggi,
    konsisten dengan kurva spesifikasi Tora.
    """
    degrees = {
        name: _membership_degree(kind, params, clamped_price)
        for name, (kind, params) in PRICE_MF_PARAMS.items()
    }
    return max(degrees, key=degrees.get)


def _classify_score(score: float) -> str:
    """Label rekomendasi dari himpunan output berderajat tertinggi.

    Titik silang Tidak Direkomendasikan/Dipertimbangkan di skor 40,
    dan Dipertimbangkan/Sangat Direkomendasikan di skor 69,29.
    """
    degrees = {
        name: _membership_degree(kind, params, score)
        for name, (kind, params) in OUTPUT_MF_PARAMS.items()
    }
    # Urutan dari yang terbaik agar hasil seri condong ke label baik.
    return max(
        ["Sangat Direkomendasikan", "Dipertimbangkan", "Tidak Direkomendasikan"],
        key=lambda name: degrees[name],
    )


def evaluate_destination(distance_km: float, price: float, rating: float) -> dict:
    """
    Menilai kelayakan kunjungan satu destinasi (Mamdani, spesifikasi Tora).

    Args:
        distance_km: Jarak dari titik awal dalam kilometer.
            Nilai di luar 0-20 km di-clamp ke batas terdekat.
        price: Harga dalam Rupiah.
            Nilai di luar Rp0-Rp200.000 di-clamp ke batas terdekat.
        rating: Rating tempat pada skala 1,0-5,0.
            Nilai di luar skala di-clamp ke batas terdekat.

    Returns:
        Dictionary dengan kunci:
            fuzzy_score: priority_score 0-100 (2 angka desimal).
            recommendation_label: "Sangat Direkomendasikan",
                "Dipertimbangkan", atau "Tidak Direkomendasikan".
            price_category: "Murah", "Sedang", atau "Mahal".
    """
    clamped_distance = _clamp(distance_km, DISTANCE_RANGE, "distance")
    clamped_price = _clamp(price, PRICE_RANGE, "price")
    clamped_rating = _clamp(rating, RATING_RANGE, "rating")

    simulation = ctrl.ControlSystemSimulation(_CONTROL_SYSTEM)
    simulation.input["distance"] = clamped_distance
    simulation.input["price"] = clamped_price
    simulation.input["rating"] = clamped_rating
    simulation.compute()

    score = round(float(simulation.output["priority_score"]), 2)

    return {
        "fuzzy_score": score,
        "recommendation_label": _classify_score(score),
        "price_category": _classify_price(clamped_price),
    }


if __name__ == "__main__":
    # Blok tes: membaca destinasi dari CSV, menghitung jaraknya dari
    # Lapangan Merdeka Medan dengan Haversine, menilai skor fuzzy-nya,
    # lalu mencetak peringkat rekomendasi dari skor tertinggi.
    # Seri skor dipecahkan review_count tertinggi (spesifikasi Tora).
    import pandas as pd

    csv_path = (
        Path(__file__).resolve().parent / "../data/destinasi_medan.csv"
    ).resolve()

    if not csv_path.exists():
        raise SystemExit(
            f"File data tidak ditemukan: {csv_path}\n"
            "Pastikan file destinasi_medan.csv sudah ada di folder backend/data/."
        )

    df = pd.read_csv(csv_path)
    required_columns = {
        "place_id",
        "place_name",
        "category",
        "latitude",
        "longitude",
        "price",
        "rating",
        "review_count",
    }
    missing = required_columns - set(df.columns)
    if missing:
        raise SystemExit(
            f"Kolom CSV tidak lengkap, yang hilang: {sorted(missing)}. "
            f"Kolom yang tersedia: {list(df.columns)}"
        )

    origin_lat, origin_lon = DEFAULT_ORIGIN
    results = []
    for _, row in df.iterrows():
        if pd.isna(row["latitude"]) or pd.isna(row["longitude"]):
            continue
        if pd.isna(row["price"]) or pd.isna(row["rating"]):
            continue

        distance = calculate_haversine(
            origin_lat,
            origin_lon,
            float(row["latitude"]),
            float(row["longitude"]),
        )
        evaluation = evaluate_destination(
            distance_km=distance,
            price=float(row["price"]),
            rating=float(row["rating"]),
        )
        results.append(
            {
                "place_name": str(row["place_name"]),
                "category": str(row["category"]),
                "distance_km": distance,
                "price": float(row["price"]),
                "rating": float(row["rating"]),
                "review_count": int(row["review_count"]),
                **evaluation,
            }
        )

    results.sort(
        key=lambda item: (
            -item["fuzzy_score"],
            -item["review_count"],
            item["distance_km"],
        )
    )

    print(f"Titik awal: Lapangan Merdeka Medan {DEFAULT_ORIGIN}")
    print("Peringkat rekomendasi destinasi (spesifikasi Tora):\n")
    for rank, item in enumerate(results, start=1):
        price_text = f"Rp{item['price']:,.0f}".replace(",", ".")
        print(
            f"{rank}. {item['place_name']} ({item['category']}) - "
            f"{item['distance_km']:.2f} km | {price_text} "
            f"({item['price_category']}) | rating {item['rating']:.1f} | "
            f"skor {item['fuzzy_score']:.2f} | {item['recommendation_label']}"
        )
