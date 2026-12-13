import { useEffect, useRef, useState } from "react";
import {
  Map,
  NavigationControl,
  Marker,
  Popup,
  LngLatBounds,
  setWorkerUrl
} from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";

setWorkerUrl(workerUrl);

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

const ORIGIN_COLOR = "#1a73e8";
const STOP_COLOR = "#16a34a";
const EMPTY_LINE = {
  type: "Feature",
  geometry: { type: "LineString", coordinates: [] }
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

// Isi popup dibangun dengan textContent agar nama tempat tidak dieksekusi sebagai HTML.
function buildPopup(title, lines) {
  const wrap = document.createElement("div");
  wrap.style.cssText = "font-size:13px;min-width:140px";

  const strong = document.createElement("strong");
  strong.textContent = title;
  wrap.appendChild(strong);

  lines.filter(Boolean).forEach((line) => {
    const row = document.createElement("div");
    row.style.cssText = "font-size:11px;color:#555;margin-top:2px";
    row.textContent = line;
    wrap.appendChild(row);
  });

  return wrap;
}

function lngLatOf(place) {
  return [Number(place.longitude), Number(place.latitude)];
}

function ensureRouteLayer(map) {
  if (!map.getSource("route-source")) {
    map.addSource("route-source", { type: "geojson", data: EMPTY_LINE });
  }
  if (!map.getLayer("route-layer")) {
    map.addLayer({
      id: "route-layer",
      type: "line",
      source: "route-source",
      layout: { "line-join": "round", "line-cap": "round" },
      paint: { "line-color": ORIGIN_COLOR, "line-width": 5 }
    });
  }
}

export default function RouteMap({ originPlace, stops, routeGeojson }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const [mapReady, setMapReady] = useState(false);

  // Inisialisasi peta sekali.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new Map({
      container: containerRef.current,
      style: OSM_STYLE,
      center: [98.6775, 3.5914],
      zoom: 13
    });

    map.addControl(new NavigationControl(), "bottom-right");
    map.on("load", () => {
      ensureRouteLayer(map);
      setMapReady(true);
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Perbarui garis rute.
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    const source = map.getSource("route-source");
    if (source) source.setData(routeGeojson);
  }, [mapReady, routeGeojson]);

  // Perbarui marker dan kamera.
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    const points = [];

    if (originPlace) {
      const lngLat = lngLatOf(originPlace);
      const marker = new Marker({ element: createPin("A", ORIGIN_COLOR) })
        .setLngLat(lngLat)
        .setPopup(
          new Popup({ offset: 16 }).setDOMContent(
            buildPopup("Titik Awal", [
              originPlace.place_name,
              originPlace.category
            ])
          )
        )
        .addTo(map);
      markersRef.current.push(marker);
      points.push(lngLat);
    }

    stops.forEach((stop, index) => {
      const lngLat = lngLatOf(stop);
      const order = stop.visit_order ?? index + 1;
      const marker = new Marker({
        element: createPin(String(order), STOP_COLOR)
      })
        .setLngLat(lngLat)
        .setPopup(
          new Popup({ offset: 16 }).setDOMContent(
            buildPopup(stop.place_name, [
              `Kunjungan ke-${order} • ${stop.category}`,
              stop.arrival_time ? `Tiba ${stop.arrival_time}` : "",
              `Skor ${Number(stop.fuzzy_score ?? 0).toFixed(2)} • ${stop.recommendation_label ?? ""}`
            ])
          )
        )
        .addTo(map);
      markersRef.current.push(marker);
      points.push(lngLat);
    });

    if (points.length === 0) return;

    if (points.length === 1) {
      map.easeTo({ center: points[0], zoom: 14, duration: 600 });
      return;
    }

    const bounds = new LngLatBounds(points[0], points[0]);
    points.forEach((point) => bounds.extend(point));

    const wide = window.innerWidth >= 768;
    map.fitBounds(bounds, {
      padding: {
        top: 60,
        bottom: 60,
        left: wide ? 480 : 40,
        right: 60
      },
      maxZoom: 15,
      duration: 800
    });
  }, [mapReady, originPlace, stops]);

  return <div ref={containerRef} className="h-full w-full" />;
}
