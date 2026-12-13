import { useEffect, useMemo, useRef, useState } from "react";
import {
  Map,
  NavigationControl,
  Marker,
  Popup,
  setWorkerUrl
} from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";

setWorkerUrl(workerUrl);

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const OSM_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "&copy; OpenStreetMap contributors"
    }
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }]
};

function createPin(label, color) {
  const el = document.createElement("div");
  el.textContent = label;
  el.style.cssText = `
    background:${color};
    color:#fff;
    width:28px;
    height:28px;
    border-radius:9999px;
    display:flex;
    align-items:center;
    justify-content:center;
    font-size:12px;
    font-weight:700;
    border:2px solid #fff;
    box-shadow:0 2px 6px rgba(0,0,0,.35);
    cursor:pointer;
  `;
  return el;
}

export default function App() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);

  const [destinations, setDestinations] = useState([]);
  const [originId, setOriginId] = useState("");
  const [destinationId, setDestinationId] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [error, setError] = useState("");
  const [recommendData, setRecommendData] = useState(null);
  const [routeGeojson, setRouteGeojson] = useState({
    type: "Feature",
    geometry: { type: "LineString", coordinates: [] }
  });

  // 1. Ambil daftar lokasi resmi dari backend: GET /api/destinations
  useEffect(() => {
    let active = true;
    setLoadingList(true);
    fetch(`${API_URL}/api/destinations`)
      .then((res) => {
        if (!res.ok)
          throw new Error(`Gagal memuat destinasi (HTTP ${res.status})`);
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
        setError(err.message || "Gagal terhubung ke backend");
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

  // 2. Panggil POST /api/recommend & ambil geometri rute saat origin/destination dipilih
  useEffect(() => {
    if (!originPlace || !destinationPlace) return;

    let cancelled = false;
    setLoadingRoute(true);
    setError("");

    async function computeRoute() {
      try {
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

        const recJson = await recRes.json();
        if (cancelled) return;
        setRecommendData(recJson);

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
          // Fallback garis lurus jika layanan rute eksternal gagal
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

    computeRoute();

    return () => {
      cancelled = true;
    };
  }, [originPlace, destinationPlace]);

  // 3. Inisialisasi MapLibre sekali
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = new Map({
      container: mapContainerRef.current,
      style: OSM_STYLE,
      center: [98.67861, 3.59038],
      zoom: 13
    });

    map.addControl(new NavigationControl(), "bottom-right");

    map.on("load", () => {
      if (!map.getSource("route-source")) {
        map.addSource("route-source", {
          type: "geojson",
          data: {
            type: "Feature",
            geometry: { type: "LineString", coordinates: [] }
          }
        });
      }
      if (!map.getLayer("route-layer")) {
        map.addLayer({
          id: "route-layer",
          type: "line",
          source: "route-source",
          layout: {
            "line-join": "round",
            "line-cap": "round"
          },
          paint: {
            "line-color": "#1a73e8",
            "line-width": 5
          }
        });
      }
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // 4. Sinkronkan marker & garis rute di map
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (originPlace) {
      const mOrigin = new Marker({ element: createPin("A", "#1a73e8") })
        .setLngLat([
          Number(originPlace.longitude),
          Number(originPlace.latitude)
        ])
        .setPopup(
          new Popup({ offset: 16 }).setHTML(
            `<strong>Lokasi Awal</strong><br/>${originPlace.place_name}<br/><span style="font-size:11px;color:#555">${originPlace.category}</span>`
          )
        )
        .addTo(map);
      markersRef.current.push(mOrigin);
    }

    if (destinationPlace) {
      const mDest = new Marker({ element: createPin("B", "#dc2626") })
        .setLngLat([
          Number(destinationPlace.longitude),
          Number(destinationPlace.latitude)
        ])
        .setPopup(
          new Popup({ offset: 16 }).setHTML(
            `<strong>Lokasi Tujuan</strong><br/>${destinationPlace.place_name}<br/><span style="font-size:11px;color:#555">${destinationPlace.category} • Rp ${Number(destinationPlace.price || 0).toLocaleString("id-ID")}</span>`
          )
        )
        .addTo(map);
      markersRef.current.push(mDest);
    }

    if (originPlace && destinationPlace) {
      const midLng =
        (Number(originPlace.longitude) + Number(destinationPlace.longitude)) /
        2;
      const midLat =
        (Number(originPlace.latitude) + Number(destinationPlace.latitude)) / 2;
      map.easeTo({ center: [midLng, midLat], zoom: 13 });
    } else if (originPlace) {
      map.easeTo({
        center: [Number(originPlace.longitude), Number(originPlace.latitude)],
        zoom: 13
      });
    }

    const applyGeojson = () => {
      const src = map.getSource("route-source");
      if (src) {
        src.setData(routeGeojson);
      }
    };

    if (map.isStyleLoaded()) {
      applyGeojson();
    } else {
      map.once("load", applyGeojson);
    }
  }, [originPlace, destinationPlace, routeGeojson]);

  const matchedDestEval = useMemo(() => {
    if (!recommendData?.recommendations || !destinationPlace) return null;
    return (
      recommendData.recommendations.find(
        (item) => String(item.place_id) === String(destinationPlace.place_id)
      ) || null
    );
  }, [recommendData, destinationPlace]);

  function handleSwap() {
    if (!originId || !destinationId) return;
    setOriginId(destinationId);
    setDestinationId(originId);
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-100 font-sans">
      {/* Map Fullscreen */}
      <div ref={mapContainerRef} className="h-full w-full" />

      {/* Floating Overlay ala Google Maps */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 w-[calc(100vw-2rem)] max-w-sm">
        <div className="pointer-events-auto rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xl backdrop-blur-md">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h1 className="text-base font-bold text-slate-900">
                Smart-Spot Medan
              </h1>
              <p className="text-xs text-slate-500">
                Pilih titik dari daftar backend
              </p>
            </div>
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
              Menghitung rute & skor dari backend...
            </div>
          )}

          {!loadingRoute && matchedDestEval && (
            <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs text-slate-700">
              <div className="flex items-center justify-between font-semibold text-slate-900">
                <span>{matchedDestEval.place_name}</span>
                <span>Peringkat #{matchedDestEval.rank}</span>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-slate-600">
                <span>
                  Jarak:{" "}
                  <strong>
                    {Number(matchedDestEval.distance_from_origin_km).toFixed(2)}{" "}
                    km
                  </strong>
                </span>
                <span>
                  Fuzzy:{" "}
                  <strong>
                    {Number(matchedDestEval.fuzzy_score).toFixed(3)}
                  </strong>
                </span>
                <span>
                  Tarif:{" "}
                  <strong>
                    Rp{" "}
                    {Number(matchedDestEval.price || 0).toLocaleString("id-ID")}
                  </strong>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
