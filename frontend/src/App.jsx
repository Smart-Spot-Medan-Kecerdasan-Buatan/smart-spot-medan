import { useEffect, useMemo, useRef, useState } from "react";
import RouteMap from "./components/RouteMap";
import RecommendPanel from "./components/RecommendPanel";
import DestinationsPage from "./pages/DestinationsPage";
import HeroLanding from "./components/HeroLanding";
import Footer from "./components/Footer";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const OSRM_BASE_URL = "https://router.project-osrm.org/route/v1/driving";
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMPTY_STOPS = [];
const EMPTY_LINE = {
  type: "Feature",
  geometry: { type: "LineString", coordinates: [] },
};

const INITIAL_FORM = {
  originId: "",
  category: "Semua",
  maxBudget: "",
  topN: 5,
  startTime: "",
  availableMinutes: "",
};

function normalizePath(pathname) {
  if (!pathname || pathname === "/") return "/";
  return pathname.replace(/\/+$/, "") || "/";
}

function extractErrorMessage(body, status) {
  const detail = body?.detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((item) => item.msg).join("; ");
  }
  if (typeof detail === "string") return detail;
  return `Permintaan gagal (HTTP ${status})`;
}

function validateForm(form) {
  if (form.maxBudget !== "") {
    const budget = Number(form.maxBudget);
    if (!Number.isFinite(budget) || budget < 0) {
      return "Bujet harus berupa angka Rupiah minimal 0.";
    }
  }
  if (form.startTime !== "" && !TIME_PATTERN.test(form.startTime)) {
    return "Jam mulai harus berformat HH:MM.";
  }
  if (form.availableMinutes !== "") {
    const minutes = Number(form.availableMinutes);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
      return "Waktu tersedia harus bilangan bulat 1-1440 menit.";
    }
  }
  return "";
}

function buildRequestBody(originPlace, form) {
  return {
    origin_lat: Number(originPlace.latitude),
    origin_lon: Number(originPlace.longitude),
    category: form.category === "Semua" ? null : form.category,
    max_budget: form.maxBudget === "" ? null : Number(form.maxBudget),
    top_n: Number(form.topN),
    start_time: form.startTime || null,
    available_minutes: form.availableMinutes === "" ? null : Number(form.availableMinutes),
  };
}

// points: array [lon, lat]. OSRM menerima urutan lon,lat;lon,lat;...
async function fetchRouteGeometry(points) {
  if (points.length < 2) return points;
  const coords = points.map(([lon, lat]) => `${lon},${lat}`).join(";");
  try {
    const res = await fetch(`${OSRM_BASE_URL}/${coords}?overview=full&geometries=geojson`);
    if (res.ok) {
      const json = await res.json();
      const geom = json?.routes?.[0]?.geometry;
      if (
        json?.code === "Ok" &&
        geom?.type === "LineString" &&
        Array.isArray(geom.coordinates) &&
        geom.coordinates.length > 1
      ) {
        return geom.coordinates;
      }
    }
  } catch {
    // Layanan OSRM tidak terjangkau: pakai garis lurus antar titik.
  }
  return points;
}

export default function App() {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));

  const [destinations, setDestinations] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");

  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");

  const [loadingRecommend, setLoadingRecommend] = useState(false);
  const [recommendError, setRecommendError] = useState("");
  const [result, setResult] = useState(null); // { data, originPlace }
  const [routeGeojson, setRouteGeojson] = useState(EMPTY_LINE);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const onPopState = () => {
      setPath(normalizePath(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/api/destinations`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Gagal memuat destinasi (HTTP ${res.status})`);
        }
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data.destinations) ? data.destinations : [];
        setDestinations(list);
        if (list.length > 0) {
          const defaultOrigin = list.find((d) => /merdeka/i.test(d.place_name)) ?? list[0];
          setForm((prev) => (prev.originId ? prev : { ...prev, originId: String(defaultOrigin.place_id) }));
        }
      })
      .catch((err) => {
        if (active) {
          setListError(err.message || "Gagal memuat daftar destinasi");
        }
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function navigate(nextPath) {
    const clean = normalizePath(nextPath);
    if (clean !== path) {
      window.history.pushState({}, "", clean);
      setPath(clean);
    }
  }

  const categories = useMemo(() => {
    const set = new Set(destinations.map((d) => d.category).filter(Boolean));
    return ["Semua", ...Array.from(set)];
  }, [destinations]);

  const selectedOrigin = useMemo(
    () => destinations.find((d) => String(d.place_id) === form.originId) ?? null,
    [destinations, form.originId],
  );

  // Peta mengikuti hasil terakhir; sebelum ada hasil, tampilkan pilihan awal.
  const mapOrigin = result ? result.originPlace : selectedOrigin;
  const mapStops = result ? result.data.optimized_route.route : EMPTY_STOPS;

  function handleFormChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleSelectAsOrigin(id) {
    setForm((prev) => ({ ...prev, originId: String(id) }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!selectedOrigin) {
      setFormError("Pilih lokasi awal terlebih dahulu.");
      return;
    }
    const validation = validateForm(form);
    if (validation) {
      setFormError(validation);
      return;
    }

    setFormError("");
    setRecommendError("");
    setLoadingRecommend(true);
    const requestId = ++requestIdRef.current;

    try {
      const res = await fetch(`${API_URL}/api/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildRequestBody(selectedOrigin, form)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(extractErrorMessage(data, res.status));
      }

      const stops = data.optimized_route?.route ?? [];
      const points = [
        [Number(selectedOrigin.longitude), Number(selectedOrigin.latitude)],
        ...stops.map((stop) => [Number(stop.longitude), Number(stop.latitude)]),
      ];
      const coordinates = await fetchRouteGeometry(points);

      if (requestId !== requestIdRef.current) return;
      setResult({ data, originPlace: selectedOrigin });
      setRouteGeojson({
        type: "Feature",
        geometry: { type: "LineString", coordinates },
      });
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setResult(null);
      setRouteGeojson(EMPTY_LINE);
      setRecommendError(err.message || "Gagal memproses rekomendasi");
    } finally {
      if (requestId === requestIdRef.current) {
        setLoadingRecommend(false);
      }
    }
  }

  if (path === "/destinations") {
    return (
      <DestinationsPage
        destinations={destinations}
        loading={loadingList}
        error={listError}
        onNavigate={navigate}
        onSelectAsOrigin={handleSelectAsOrigin}
      />
    );
  }

  return (
    <div className="w-full bg-slate-100 font-sans">
      <HeroLanding onNavigate={navigate} />
      <section id="interactive-map" className="relative h-screen w-full overflow-hidden">
        <RouteMap originPlace={mapOrigin} stops={mapStops} routeGeojson={routeGeojson} />
        <RecommendPanel
          destinations={destinations}
          categories={categories}
          loadingList={loadingList}
          listError={listError}
          form={form}
          formError={formError}
          onFormChange={handleFormChange}
          onSubmit={handleSubmit}
          loading={loadingRecommend}
          error={recommendError}
          originPlace={result ? result.originPlace : null}
          result={result ? result.data : null}
          onNavigate={navigate}
        />
      </section>
      <Footer />
    </div>
  );
}
