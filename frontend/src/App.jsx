import { useEffect, useMemo, useState } from "react";
import RouteMap from "./components/RouteMap";
import DestinationsPage from "./pages/DestinationsPage";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function normalizePath(pathname) {
  if (!pathname || pathname === "/") return "/";
  return pathname.replace(/\/+$/, "") || "/";
}

export default function App() {
  const [path, setPath] = useState(() =>
    normalizePath(window.location.pathname)
  );

  const [destinations, setDestinations] = useState([]);
  const [originId, setOriginId] = useState("");
  const [destinationId, setDestinationId] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [error, setError] = useState("");
  const [routeGeojson, setRouteGeojson] = useState({
    type: "Feature",
    geometry: { type: "LineString", coordinates: [] }
  });

  useEffect(() => {
    const onPopState = () => {
      setPath(normalizePath(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function navigate(nextPath) {
    const clean = normalizePath(nextPath);
    if (clean !== path) {
      window.history.pushState({}, "", clean);
      setPath(clean);
    }
  }

  useEffect(() => {
    let active = true;
    setLoadingList(true);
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
          setOriginId(String(list[0].place_id));
          const second =
            list.find((d) => String(d.place_id) !== String(list[0].place_id)) ||
            list[0];
          setDestinationId(String(second.place_id));
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Gagal memuat daftar destinasi dari backend");
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const originPlace = useMemo(
    () =>
      destinations.find((d) => String(d.place_id) === String(originId)) || null,
    [destinations, originId]
  );

  const destinationPlace = useMemo(
    () =>
      destinations.find((d) => String(d.place_id) === String(destinationId)) ||
      null,
    [destinations, destinationId]
  );

  useEffect(() => {
    if (!originPlace || !destinationPlace) return;

    let cancelled = false;
    setLoadingRoute(true);
    setError("");

    async function loadRoute() {
      try {
        // Memanggil POST /api/recommend agar endpoint rekomendasi tetap terintegrasi
        const recRes = await fetch(`${API_URL}/api/recommend`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            origin_lat: Number(originPlace.latitude),
            origin_lon: Number(originPlace.longitude),
            category: null,
            max_budget: null,
            top_n: 5
          })
        });
        if (!recRes.ok) {
          const errBody = await recRes.json().catch(() => ({}));
          throw new Error(errBody.detail?.[0]?.msg || `HTTP ${recRes.status}`);
        }
        await recRes.json();

        const oLng = Number(originPlace.longitude);
        const oLat = Number(originPlace.latitude);
        const dLng = Number(destinationPlace.longitude);
        const dLat = Number(destinationPlace.latitude);

        let coords = [
          [oLng, oLat],
          [dLng, dLat]
        ];

        try {
          const osrmRes = await fetch(
            `https://router.project-osrm.org/route/v1/driving/${oLng},${oLat};${dLng},${dLat}?overview=full&geometries=geojson`
          );
          if (osrmRes.ok) {
            const osrmJson = await osrmRes.json();
            const geom = osrmJson?.routes?.[0]?.geometry;
            if (
              geom?.type === "LineString" &&
              Array.isArray(geom.coordinates)
            ) {
              coords = geom.coordinates;
            }
          }
        } catch {
          // Fallback garis lurus jika layanan rute tidak terjangkau
        }

        if (cancelled) return;
        setRouteGeojson({
          type: "Feature",
          geometry: {
            type: "LineString",
            coordinates: coords
          }
        });
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Gagal memproses rute");
        }
      } finally {
        if (!cancelled) {
          setLoadingRoute(false);
        }
      }
    }

    loadRoute();

    return () => {
      cancelled = true;
    };
  }, [originPlace, destinationPlace]);

  function handleSwap() {
    if (!originId || !destinationId) return;
    setOriginId(destinationId);
    setDestinationId(originId);
  }

  if (path === "/destinations") {
    return (
      <DestinationsPage
        destinations={destinations}
        loading={loadingList}
        error={error}
        onNavigate={navigate}
        onSelectAsOrigin={setOriginId}
        onSelectAsDestination={setDestinationId}
      />
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-100 font-sans">
      <RouteMap
        originPlace={originPlace}
        destinationPlace={destinationPlace}
        routeGeojson={routeGeojson}
      />

      <div className="pointer-events-none absolute top-4 left-4 z-10 w-[calc(100vw-2rem)] max-w-sm">
        <div className="pointer-events-auto rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xl backdrop-blur-md">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h1 className="text-base font-bold text-slate-900">
                Smart-Spot Medan
              </h1>
              <p className="text-xs text-slate-500">
                Rute titik awal & tujuan dari backend
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => navigate("/destinations")}
                className="rounded-lg border border-slate-200 bg-yellow-500 px-2.5 py-1.5 text-xs font-medium text-slate-100 hover:bg-yellow-600"
              >
                Tabel
              </button>
              <button
                type="button"
                onClick={handleSwap}
                disabled={loadingList || !originId || !destinationId}
                title="Tukar Lokasi Awal & Tujuan"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                ⇅ Tukar
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#1a73e8]" />
                Lokasi Awal
              </span>
              <select
                value={originId}
                disabled={loadingList || destinations.length === 0}
                onChange={(e) => setOriginId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1a73e8] focus:outline-none disabled:bg-slate-100"
              >
                {loadingList ? (
                  <option value="">Memuat lokasi dari server...</option>
                ) : (
                  destinations.map((d) => (
                    <option key={d.place_id} value={String(d.place_id)}>
                      {d.place_name} ({d.category})
                    </option>
                  ))
                )}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#dc2626]" />
                Lokasi Tujuan
              </span>
              <select
                value={destinationId}
                disabled={loadingList || destinations.length === 0}
                onChange={(e) => setDestinationId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#dc2626] focus:outline-none disabled:bg-slate-100"
              >
                {loadingList ? (
                  <option value="">Memuat lokasi dari server...</option>
                ) : (
                  destinations.map((d) => (
                    <option key={d.place_id} value={String(d.place_id)}>
                      {d.place_name} ({d.category})
                    </option>
                  ))
                )}
              </select>
            </label>
          </div>

          {error && (
            <div className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          {loadingRoute && (
            <div className="mt-3 text-xs font-medium text-[#1a73e8]">
              Memperbarui rute...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
