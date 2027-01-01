"use client";
/** Click-to-pin map for the listing form (same MapLibre/MapTiler setup as the detail map). The pin can be dragged to fine-tune. */
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { BAKU_CENTER } from "@/lib/geo";
import { DEFAULT_ZOOM, PIN_ZOOM, getMapConfig, normalizeLngLat } from "@/lib/map-config";
import { useI18n } from "@/lib/i18n/client";
export const pinMapConfig = () => getMapConfig(process.env.NEXT_PUBLIC_MAPTILER_KEY, process.env.NEXT_PUBLIC_MAP_STYLE);
export default function LocationPinPicker({ value, onPick }: { value: { lat: number; lng: number } | null; onPick: (p: { lat: number; lng: number }) => void }) {
  const { t } = useI18n(); const box = useRef<HTMLDivElement>(null); const marker = useRef<Marker | null>(null); const mapRef = useRef<MapLibreMap | null>(null);
  const pick = useRef(onPick); pick.current = onPick; const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const config = pinMapConfig(); const styleUrl = config.ok ? config.styleUrl : null; const latest = useRef(value); latest.current = value;
  useEffect(() => {
    if (!styleUrl || !box.current) return; let cancelled = false; let map: MapLibreMap | null = null;
    (async () => {
      try {
        const ml = await import("maplibre-gl"); if (cancelled || !box.current) return;
        const s = latest.current;
        map = new ml.Map({ container: box.current, style: styleUrl, center: s ? [s.lng, s.lat] : BAKU_CENTER, zoom: s ? PIN_ZOOM : DEFAULT_ZOOM, dragRotate: false }); mapRef.current = map;
        map.touchZoomRotate.disableRotation(); map.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
        const m = new ml.Marker({ draggable: true, color: "#0B192C" }); marker.current = m; if (s) m.setLngLat([s.lng, s.lat]).addTo(map);
        const emit = (lng: number, lat: number) => { const p = normalizeLngLat(lng, lat); if (p) pick.current({ lat: Number(p.lat.toFixed(6)), lng: Number(p.lng.toFixed(6)) }); };
        map.on("click", (e) => { m.setLngLat(e.lngLat).addTo(map!); emit(e.lngLat.lng, e.lngLat.lat); });
        m.on("dragend", () => { const l = m.getLngLat(); emit(l.lng, l.lat); });
        map.on("load", () => { if (!cancelled) setStatus("ready"); }); map.on("error", () => { if (!cancelled && !map?.loaded()) setStatus("error"); });
      } catch { if (!cancelled) setStatus("error"); }
    })();
    return () => { cancelled = true; map?.remove(); mapRef.current = null; marker.current = null; };
  }, [styleUrl]);
  // The pin can also be set from outside (a restored draft) or cleared, after the map already exists.
  useEffect(() => {
    const map = mapRef.current, m = marker.current; if (!map || !m) return;
    if (!value) { m.remove(); return; }
    const at = m.getLngLat();
    if (at && Math.abs(at.lat - value.lat) < 1e-5 && Math.abs(at.lng - value.lng) < 1e-5) return; // placed by the user
    m.setLngLat([value.lng, value.lat]).addTo(map); map.jumpTo({ center: [value.lng, value.lat], zoom: PIN_ZOOM });
  }, [value]);
  if (!config.ok) return <p role="status" className="rounded-lg border border-line bg-soft p-3 text-sm text-mute">{t(config.reason === "missing_key" ? "map.missingKey" : "map.invalidKey")}</p>;
  return (<div><div className="relative overflow-hidden rounded-xl border border-line bg-[#F3F4F6]"><div ref={box} className="h-[320px] w-full max-md:h-[260px]" role="region" aria-label={t("f.pin")} />
    {status !== "ready" && <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-mute" role="status">{status === "loading" ? t("map.loading") : t("map.failed")}</div>}</div>
    <p className="mt-2 text-xs text-mute">{value ? `${value.lat}, ${value.lng}` : t("f.pinHint")}</p></div>);
}
