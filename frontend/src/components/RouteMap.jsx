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
      tileSize: 256
    }
  },
  layers: [
    {
      id: "osm",
      type: "raster",
      source: "osm"
    }
  ]
};

export default function RouteMap({ origin }) {
  const mapEl = useRef(null);

  useEffect(() => {
    if (!mapEl.current) return;

    const lat = origin?.latitude ?? 3.5914;
    const lng = origin?.longitude ?? 98.6775;

    const map = new Map({
      container: mapEl.current,
      style: OSM_STYLE,
      center: [lng, lat],
      zoom: 13
    });

    map.addControl(new NavigationControl(), "top-right");
    new Marker()
      .setLngLat([lng, lat])
      .setPopup(new Popup().setText("Medan"))
      .addTo(map);

    return () => map.remove();
  }, [origin?.latitude, origin?.longitude]);

  return <div ref={mapEl} className="h-[420px] w-full rounded-lg border" />;
}
