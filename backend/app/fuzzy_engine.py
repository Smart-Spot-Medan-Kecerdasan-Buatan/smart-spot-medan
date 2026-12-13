"""
Mesin inferensi Fuzzy Logic (Mamdani) untuk Smart-Spot Medan.

Modul ini menilai kelayakan kunjungan sebuah destinasi wisata/kuliner
di Kota Medan berdasarkan tiga variabel input:

    1. jarak  (km)      : dekat, terjangkau, jauh
    2. harga  (Rupiah)  : murah, sedang, mahal
    3. rating (1.0-5.0) : rendah, sedang, tinggi

Outputnya adalah skor kelayakan 0-100 dengan himpunan:
kurang_direkomendasikan, cukup_direkomendasikan, dan
sangat_direkomendasikan.

Alur inferensi Mamdani yang dipakai:
    fuzzification -> evaluasi 27 aturan IF-THEN (operator AND = min)
    -> implikasi (clipping himpunan output) -> agregasi (max)
    -> defuzzifikasi Centroid menjadi satu angka skor pasti.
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
# Batas semesta (universe of discourse) setiap variabel.
# Nilai input di luar batas ini akan di-clamp, bukan menimbulkan error.
# ----------------------------------------------------------------------
DISTANCE_RANGE = (0.0, 15.0)        # km
PRICE_RANGE = (0.0, 150_000.0)      # Rupiah
RATING_RANGE = (1.0, 5.0)           # skala rating Google Maps
SCORE_RANGE = (0.0, 100.0)          # skor kelayakan

# Parameter fungsi keanggotaan harga dan output disimpan sebagai
# konstanta agar bisa dipakai ulang untuk klasifikasi label
# (price_category dan recommendation_label) tanpa duplikasi angka.
# Format: nama himpunan -> (jenis kurva, parameter kurva).
PRICE_MF_PARAMS = {
    # Murah penuh sampai Rp20.000, lalu menurun hingga habis di Rp50.000.
    "murah": ("trap", [0, 0, 20_000, 50_000]),
    # Sedang memuncak di Rp60.000 (makan + minum khas mahasiswa).
    "sedang": ("tri", [25_000, 60_000, 100_000]),
    # Mahal mulai terasa di Rp75.000, penuh mulai Rp110.000.
    "mahal": ("trap", [75_000, 110_000, 150_000, 150_000]),
}

OUTPUT_MF_PARAMS = {
    "kurang_direkomendasikan": ("trap", [0, 0, 25, 45]),
    "cukup_direkomendasikan": ("tri", [30, 50, 75]),
    "sangat_direkomendasikan": ("trap", [60, 80, 100, 100]),
}

PRICE_CATEGORY_LABELS = {
    "murah": "Murah / Terjangkau",
    "sedang": "Sedang",
    "mahal": "Mahal",
}

RECOMMENDATION_LABELS = {
    "sangat_direkomendasikan": "Sangat Direkomendasikan",
    "cukup_direkomendasikan": "Cukup Direkomendasikan",
    "kurang_direkomendasikan": "Kurang Direkomendasikan",
}


def _apply_membership(kind: str, params: list, universe: np.ndarray) -> np.ndarray:
    """Membuat kurva keanggotaan segitiga/trapesium pada sebuah semesta."""
    if kind == "trap":
        return fuzz.trapmf(universe, params)
    return fuzz.trimf(universe, params)


def _membership_degree(kind: str, params: list, value: float) -> float:
    """Menghitung derajat keanggotaan satu nilai crisp pada satu himpunan."""
    return float(_apply_membership(kind, params, np.array([value], dtype=float))[0])


def _build_control_system() -> ctrl.ControlSystem:
    """Membangun variabel fuzzy, fungsi keanggotaan, dan 27 aturan IF-THEN."""
    # Semesta dibuat dengan linspace agar titik ujungnya persis
    # (0, 15, 150.000, 5.0, 100) sehingga nilai batas tidak error.
    # Resolusi: jarak 0,01 km; harga Rp100; rating 0,01; skor 0,1.
    jarak = ctrl.Antecedent(np.linspace(*DISTANCE_RANGE, 1501), "jarak")
    harga = ctrl.Antecedent(np.linspace(*PRICE_RANGE, 1501), "harga")
    rating = ctrl.Antecedent(np.linspace(*RATING_RANGE, 401), "rating")
    skor = ctrl.Consequent(
        np.linspace(*SCORE_RANGE, 1001),
        "skor_kelayakan",
        defuzzify_method="centroid",
    )

    # --- Input 1: jarak (km) ---
    # Dekat penuh <= 2 km (jalan kaki / ojek pendek), habis di 5 km.
    jarak["dekat"] = fuzz.trapmf(jarak.universe, [0, 0, 2, 5])
    # Terjangkau memuncak di 5 km, rentang 2-9 km.
    jarak["terjangkau"] = fuzz.trimf(jarak.universe, [2, 5, 9])
    # Jauh mulai terasa di 6 km, penuh mulai 10 km.
    jarak["jauh"] = fuzz.trapmf(jarak.universe, [6, 10, 15, 15])

    # --- Input 2: harga (Rupiah) ---
    for name, (kind, params) in PRICE_MF_PARAMS.items():
        harga[name] = _apply_membership(kind, params, harga.universe)

    # --- Input 3: rating (1.0-5.0) ---
    # Rating Google Maps cenderung tinggi, jadi ambangnya digeser naik:
    # 3,5 dianggap biasa saja, >= 4,5 baru benar-benar tinggi.
    rating["rendah"] = fuzz.trapmf(rating.universe, [1, 1, 2.5, 3.5])
    rating["sedang"] = fuzz.trimf(rating.universe, [2.5, 3.5, 4.5])
    rating["tinggi"] = fuzz.trapmf(rating.universe, [3.8, 4.5, 5, 5])

    # --- Output: skor kelayakan (0-100) ---
    for name, (kind, params) in OUTPUT_MF_PARAMS.items():
        skor[name] = _apply_membership(kind, params, skor.universe)

    # --- Basis aturan: 3 x 3 x 3 = 27 kombinasi IF-THEN ---
    # Setiap himpunan input diberi poin kelayakan (2 = paling baik,
    # 0 = paling buruk). Total poin menentukan konsekuen aturan:
    #   total >= 5  -> sangat_direkomendasikan (4 aturan)
    #   total 3-4   -> cukup_direkomendasikan  (13 aturan)
    #   total <= 2  -> kurang_direkomendasikan (10 aturan)
    # Skema ini menjamin basis aturan lengkap dan monoton: memperbaiki
    # salah satu input tidak pernah menurunkan rekomendasi.
    distance_points = {"dekat": 2, "terjangkau": 1, "jauh": 0}
    price_points = {"murah": 2, "sedang": 1, "mahal": 0}
    rating_points = {"tinggi": 2, "sedang": 1, "rendah": 0}

    rules = []
    for distance_name, d_points in distance_points.items():
        for price_name, p_points in price_points.items():
            for rating_name, r_points in rating_points.items():
                total = d_points + p_points + r_points
                if total >= 5:
                    consequent = "sangat_direkomendasikan"
                elif total >= 3:
                    consequent = "cukup_direkomendasikan"
                else:
                    consequent = "kurang_direkomendasikan"
                rules.append(
                    ctrl.Rule(
                        jarak[distance_name]
                        & harga[price_name]
                        & rating[rating_name],
                        skor[consequent],
                    )
                )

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
    """Mengklasifikasikan harga ke label yang mudah dipahami pengguna.

    Label dipilih dari himpunan harga dengan derajat keanggotaan
    tertinggi pada harga tersebut, jadi konsisten dengan kurva fuzzy
    yang dipakai mesin inferensi.
    """
    degrees = {
        name: _membership_degree(kind, params, clamped_price)
        for name, (kind, params) in PRICE_MF_PARAMS.items()
    }
    best = max(degrees, key=degrees.get)
    return PRICE_CATEGORY_LABELS[best]


def _classify_score(score: float) -> str:
    """Mengubah skor defuzzifikasi menjadi label rekomendasi.

    Label adalah himpunan output dengan derajat keanggotaan tertinggi
    pada skor tersebut (titik silang cukup/sangat di 66,67 dan
    kurang/cukup di 37,5).
    """
    degrees = {
        name: _membership_degree(kind, params, score)
        for name, (kind, params) in OUTPUT_MF_PARAMS.items()
    }
    # Urutan pemeriksaan dibuat dari yang terbaik agar hasil seri
    # (mis. tepat di titik silang) condong ke label yang lebih baik.
    best = max(
        ["sangat_direkomendasikan", "cukup_direkomendasikan", "kurang_direkomendasikan"],
        key=lambda name: degrees[name],
    )
    return RECOMMENDATION_LABELS[best]


def evaluate_destination(distance_km: float, price: float, rating: float) -> dict:
    """
    Menilai kelayakan kunjungan satu destinasi dengan Fuzzy Mamdani.

    Args:
        distance_km: Jarak dari titik awal dalam kilometer.
            Nilai di luar 0-15 km di-clamp ke batas terdekat.
        price: Harga dalam Rupiah.
            Nilai di luar Rp0-Rp150.000 di-clamp ke batas terdekat.
        rating: Rating tempat pada skala 1.0-5.0.
            Nilai di luar skala di-clamp ke batas terdekat.

    Returns:
        Dictionary dengan kunci:
            fuzzy_score: Skor kelayakan 0-100 (2 angka desimal).
            recommendation_label: "Sangat Direkomendasikan",
                "Cukup Direkomendasikan", atau "Kurang Direkomendasikan".
            price_category: "Murah / Terjangkau", "Sedang", atau "Mahal".
    """
    clamped_distance = _clamp(distance_km, DISTANCE_RANGE, "jarak")
    clamped_price = _clamp(price, PRICE_RANGE, "harga")
    clamped_rating = _clamp(rating, RATING_RANGE, "rating")

    simulation = ctrl.ControlSystemSimulation(_CONTROL_SYSTEM)
    simulation.input["jarak"] = clamped_distance
    simulation.input["harga"] = clamped_price
    simulation.input["rating"] = clamped_rating
    simulation.compute()

    score = round(float(simulation.output["skor_kelayakan"]), 2)

    return {
        "fuzzy_score": score,
        "recommendation_label": _classify_score(score),
        "price_category": _classify_price(clamped_price),
    }


if __name__ == "__main__":
    # Blok tes: membaca destinasi dari CSV, menghitung jaraknya dari
    # Lapangan Merdeka Medan dengan Haversine, menilai skor fuzzy-nya,
    # lalu mencetak peringkat rekomendasi dari skor tertinggi.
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
        # Lewati baris yang datanya kosong agar tidak error.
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
                **evaluation,
            }
        )

    # Peringkat dari skor tertinggi; jika seri, yang lebih dekat menang.
    results.sort(key=lambda item: (-item["fuzzy_score"], item["distance_km"]))

    print(f"Titik awal: Lapangan Merdeka Medan {DEFAULT_ORIGIN}")
    print("Peringkat rekomendasi destinasi:\n")
    for rank, item in enumerate(results, start=1):
        price_text = f"Rp{item['price']:,.0f}".replace(",", ".")
        print(
            f"{rank}. {item['place_name']} ({item['category']}) - "
            f"{item['distance_km']:.2f} km | {price_text} "
            f"({item['price_category']}) | rating {item['rating']:.1f} | "
            f"skor {item['fuzzy_score']:.2f} | {item['recommendation_label']}"
        )