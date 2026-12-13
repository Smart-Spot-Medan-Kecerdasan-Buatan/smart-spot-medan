import { useEffect, useRef } from "react";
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
function ensureRouteLayer(map) {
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
}

export default function RouteMap({
  originPlace,
  destinationPlace,
  routeGeojson
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);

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
      try {
        ensureRouteLayer(map);
        const src = map.getSource("route-source");
        if (src && routeGeojson) {
          src.setData(routeGeojson);
        }
      } catch {
        map.once("load", applyGeojson);
      }
    };

    applyGeojson();

    if (map.isStyleLoaded()) {
      applyGeojson();
    } else {
      map.once("load", applyGeojson);
    }
  }, [originPlace, destinationPlace, routeGeojson]);

  return <div ref={containerRef} className="h-full w-full" />;
}
