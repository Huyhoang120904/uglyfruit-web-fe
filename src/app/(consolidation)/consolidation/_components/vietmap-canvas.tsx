"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap, Marker as MapLibreMarker } from "maplibre-gl";
import { Crosshair, EyeOff, Layers, MapPin, Maximize2, Navigation } from "lucide-react";
import {
  TRIP_PALETTE,
  VIETMAP_STYLE_LABELS,
  type ConsolidationDestination,
  type PlannedTrip,
  type VietMapStyle,
} from "@/app/(consolidation)/_schemas";
import { cn } from "@/lib/utils";

export type MapPickMode = "none" | "pickup" | "destination";

export interface CanvasMarkerPoint {
  id: string;
  label: string;
  sublabel?: string;
  lat: number;
  lng: number;
  kind: "own_point" | "lot" | "sandbox_lot" | "factory";
  feederRequired?: boolean;
}

interface VietMapCanvasProps {
  styleId: VietMapStyle;
  onStyleChange: (next: VietMapStyle) => void;
  pickMode: MapPickMode;
  onMapPick?: (coords: { lat: number; lng: number }) => void;
  trips: PlannedTrip[];
  activeTripCode: string | null;
  onSelectTrip?: (tripCode: string) => void;
  destination: ConsolidationDestination | null;
  pendingMarkers: CanvasMarkerPoint[];
  hiddenStopsNotice?: string | null;
}

const DEFAULT_CENTER: [number, number] = [107.18, 10.98];
const DEFAULT_ZOOM = 9.2;
const ROUTES_SOURCE_ID = "consolidation-routes";
const ROUTE_INACTIVE_CASING_LAYER_ID = "consolidation-routes-inactive-casing";
const ROUTE_CASING_LAYER_ID = "consolidation-routes-casing";
const ROUTE_INACTIVE_LAYER_ID = "consolidation-routes-inactive";
const ROUTE_ACTIVE_LAYER_ID = "consolidation-routes-active";

function buildRouteGeoJson(trips: PlannedTrip[], activeTripCode: string | null) {
  return {
    type: "FeatureCollection" as const,
    features: trips
      .filter((trip) => trip.route_geometry.length >= 2)
      .map((trip, index) => {
        const isActive = activeTripCode
          ? trip.trip_code === activeTripCode
          : index === 0;
        const color =
          trip.color_hex ||
          TRIP_PALETTE[index % TRIP_PALETTE.length] ||
          "#1f5c3a";
        return {
          type: "Feature" as const,
          properties: {
            trip_code: trip.trip_code,
            color,
            active: isActive ? 1 : 0,
          },
          geometry: {
            type: "LineString" as const,
            coordinates: trip.route_geometry,
          },
        };
      }),
  };
}

function createPopupContent(lines: Array<{ text: string; strong?: boolean; tone?: "warn" | "info" }>) {
  const wrap = document.createElement("div");
  wrap.className = "space-y-0.5 text-[11px] leading-snug text-[#1d2a20] font-sans max-w-[230px]";
  for (const line of lines) {
    const el = document.createElement("div");
    el.textContent = line.text;
    if (line.strong) el.className = "font-semibold text-[#1d2a20]";
    else if (line.tone === "warn") el.className = "font-semibold text-[#85520c]";
    else if (line.tone === "info") el.className = "font-medium text-[#224c48]";
    else el.className = "text-[#505e50]";
    wrap.appendChild(el);
  }
  return wrap;
}

export function VietMapCanvas({
  styleId,
  onStyleChange,
  pickMode,
  onMapPick,
  trips,
  activeTripCode,
  onSelectTrip,
  destination,
  pendingMarkers,
  hiddenStopsNotice,
}: VietMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const maplibreglRef = useRef<typeof import("maplibre-gl") | null>(null);
  const markersRef = useRef<MapLibreMarker[]>([]);
  const pickModeRef = useRef<MapPickMode>(pickMode);
  const onMapPickRef = useRef(onMapPick);
  const onSelectTripRef = useRef(onSelectTrip);
  const lastBoundsKeyRef = useRef<string>("");
  const lastBoundsRef = useRef<InstanceType<typeof import("maplibre-gl").LngLatBounds> | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    pickModeRef.current = pickMode;
    onMapPickRef.current = onMapPick;
    onSelectTripRef.current = onSelectTrip;
    const map = mapRef.current;
    if (map) {
      map.getCanvas().style.cursor = pickMode === "none" ? "" : "crosshair";
    }
  }, [pickMode, onMapPick, onSelectTrip]);

  // Khởi tạo MapLibre GL phía client bằng VietMap PNG raster proxy nội bộ
  useEffect(() => {
    if (typeof window === "undefined" || !containerRef.current) return;
    let disposed = false;
    let resizeObserver: ResizeObserver | null = null;

    async function initMap() {
      try {
        const ml = await import("maplibre-gl");
        if (disposed || !containerRef.current) return;
        maplibreglRef.current = ml;

        const origin = window.location.origin;
        ml.setWorkerUrl(`${origin}/maplibre-gl-worker.js`);

        const map = new ml.Map({
          container: containerRef.current,
          center: DEFAULT_CENTER,
          zoom: DEFAULT_ZOOM,
          minZoom: 5,
          maxZoom: 18,
          maxBounds: [
            [95, 3],
            [122, 26],
          ],
          attributionControl: { compact: true },
          style: {
            version: 8,
            sources: {
              "vietmap-tm": {
                type: "raster",
                tiles: [`${origin}/api/v1/vietmap/tiles/tm/{z}/{x}/{y}`],
                tileSize: 256,
                maxzoom: 18,
                attribution: "© VietMap",
              },
              "vietmap-lm": {
                type: "raster",
                tiles: [`${origin}/api/v1/vietmap/tiles/lm/{z}/{x}/{y}`],
                tileSize: 256,
                maxzoom: 18,
                attribution: "© VietMap",
              },
            },
            layers: [
              {
                id: "vietmap-tm-layer",
                type: "raster",
                source: "vietmap-tm",
                layout: { visibility: "visible" },
              },
              {
                id: "vietmap-lm-layer",
                type: "raster",
                source: "vietmap-lm",
                layout: { visibility: "none" },
              },
            ],
          },
        });

        map.addControl(new ml.NavigationControl({ showCompass: true }), "top-right");

        map.on("load", () => {
          if (disposed) return;

          map.addSource(ROUTES_SOURCE_ID, {
            type: "geojson",
            data: buildRouteGeoJson([], null),
          });

          map.addLayer({
            id: ROUTE_INACTIVE_CASING_LAYER_ID,
            type: "line",
            source: ROUTES_SOURCE_ID,
            filter: ["==", ["get", "active"], 0],
            layout: { "line-join": "round", "line-cap": "round" },
            paint: {
              "line-color": "#FFFFFF",
              "line-width": 7.5,
              "line-opacity": 0.85,
            },
          });

          map.addLayer({
            id: ROUTE_INACTIVE_LAYER_ID,
            type: "line",
            source: ROUTES_SOURCE_ID,
            filter: ["==", ["get", "active"], 0],
            layout: { "line-join": "round", "line-cap": "round" },
            paint: {
              "line-color": ["get", "color"],
              "line-width": 4.5,
              "line-opacity": 0.85,
            },
          });

          map.addLayer({
            id: ROUTE_CASING_LAYER_ID,
            type: "line",
            source: ROUTES_SOURCE_ID,
            filter: ["==", ["get", "active"], 1],
            layout: { "line-join": "round", "line-cap": "round" },
            paint: {
              "line-color": "#FFFFFF",
              "line-width": 10.5,
              "line-opacity": 0.95,
            },
          });

          map.addLayer({
            id: ROUTE_ACTIVE_LAYER_ID,
            type: "line",
            source: ROUTES_SOURCE_ID,
            filter: ["==", ["get", "active"], 1],
            layout: { "line-join": "round", "line-cap": "round" },
            paint: {
              "line-color": ["get", "color"],
              "line-width": 6,
              "line-opacity": 1,
            },
          });

          const handleLineClick = (e: { features?: Array<{ properties?: Record<string, unknown> }> }) => {
            if (pickModeRef.current !== "none") return;
            const code = e.features?.[0]?.properties?.trip_code;
            if (typeof code === "string") {
              onSelectTripRef.current?.(code);
            }
          };

          map.on("click", ROUTE_INACTIVE_LAYER_ID, handleLineClick);
          map.on("click", ROUTE_ACTIVE_LAYER_ID, handleLineClick);
          map.on("mouseenter", ROUTE_INACTIVE_LAYER_ID, () => {
            if (pickModeRef.current === "none") map.getCanvas().style.cursor = "pointer";
          });
          map.on("mouseleave", ROUTE_INACTIVE_LAYER_ID, () => {
            map.getCanvas().style.cursor =
              pickModeRef.current === "none" ? "" : "crosshair";
          });

          map.on("click", (e) => {
            if (pickModeRef.current !== "none" && onMapPickRef.current) {
              onMapPickRef.current({
                lat: Number(e.lngLat.lat.toFixed(5)),
                lng: Number(e.lngLat.lng.toFixed(5)),
              });
            }
          });

          mapRef.current = map;
          setMapReady(true);
        });

        resizeObserver = new ResizeObserver(() => {
          map.resize();
        });
        if (containerRef.current) {
          resizeObserver.observe(containerRef.current);
        }

        mapRef.current = map;
      } catch (err) {
        if (!disposed) {
          setMapError(
            err instanceof Error
              ? `Không khởi tạo được bản đồ VietMap (WebGL): ${err.message}`
              : "Thiết bị hiện tại không hỗ trợ WebGL để hiển thị bản đồ VietMap.",
          );
        }
      }
    }

    void initMap();

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      for (const m of markersRef.current) {
        m.remove();
      }
      markersRef.current = [];
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Chuyển đổi style raster Đường phố (tm) / Sáng (lm) mà không làm mất route layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (map.getLayer("vietmap-tm-layer") && map.getLayer("vietmap-lm-layer")) {
      map.setLayoutProperty(
        "vietmap-tm-layer",
        "visibility",
        styleId === "tm" ? "visible" : "none",
      );
      map.setLayoutProperty(
        "vietmap-lm-layer",
        "visibility",
        styleId === "lm" ? "visible" : "none",
      );
    }
  }, [styleId, mapReady]);

  // Đồng bộ GeoJSON tuyến đường, marker và fitBounds
  useEffect(() => {
    const map = mapRef.current;
    const ml = maplibreglRef.current;
    if (!map || !ml || !mapReady) return;

    const source = map.getSource(ROUTES_SOURCE_ID) as
      | { setData: (data: ReturnType<typeof buildRouteGeoJson>) => void }
      | undefined;
    if (source) {
      source.setData(buildRouteGeoJson(trips, activeTripCode));
    }

    for (const marker of markersRef.current) {
      marker.remove();
    }
    markersRef.current = [];

    const bounds = new ml.LngLatBounds();
    let hasPoint = false;

    const extend = (lng: number, lat: number) => {
      if (
        Number.isFinite(lng) &&
        Number.isFinite(lat) &&
        lat >= 5 &&
        lat <= 26 &&
        lng >= 98 &&
        lng <= 118
      ) {
        bounds.extend([lng, lat]);
        hasPoint = true;
      }
    };

    if (trips.length > 0) {
      trips.forEach((trip, tripIdx) => {
        const isActive = activeTripCode
          ? trip.trip_code === activeTripCode
          : tripIdx === 0;
        const color =
          trip.color_hex ||
          TRIP_PALETTE[tripIdx % TRIP_PALETTE.length] ||
          "#1f5c3a";

        for (const [lng, lat] of trip.route_geometry) {
          extend(lng, lat);
        }

        for (const stop of trip.stops) {
          if (stop.stop_type === "factory_dropoff" || stop.stop_type === "destination") continue;
          if (
            stop.geo_lat === null ||
            stop.geo_lng === null ||
            !Number.isFinite(stop.geo_lat) ||
            !Number.isFinite(stop.geo_lng)
          ) {
            continue;
          }

          const stopLat = stop.geo_lat;
          const stopLng = stop.geo_lng;
          extend(stopLng, stopLat);
          // Bare outer wrapper so MapLibre's inline transform/anchor isn't multiplied by scale/relative/transition
          const wrapper = document.createElement("div");
          wrapper.style.zIndex = isActive ? "2" : "1";

          const el = document.createElement("button");
          el.type = "button";
          el.setAttribute("aria-label", `${trip.trip_code} điểm ${stop.sequence}: ${stop.label}`);
          el.className = cn(
            "relative flex items-center justify-center rounded-full border-2 border-white font-mono text-xs font-extrabold text-white shadow-md transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f3326]",
            isActive ? "size-8 scale-105" : "size-6 opacity-90 hover:opacity-100",
          );
          el.style.backgroundColor = color;
          el.textContent = String(stop.sequence);

          if (stop.feeder_transfer_required) {
            const feederBadge = document.createElement("span");
            feederBadge.textContent = "TB";
            feederBadge.title = "Cần xe tăng bo ra đường lớn";
            feederBadge.className =
              "absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-sm border border-white bg-[#b7791f] px-0.5 font-mono text-[8px] font-bold leading-none text-white";
            el.appendChild(feederBadge);
          }

          el.addEventListener("click", (evt) => {
            if (pickModeRef.current !== "none") return;
            evt.stopPropagation();
            onSelectTripRef.current?.(trip.trip_code);
          });

          wrapper.appendChild(el);

          const popupLines: Array<{ text: string; strong?: boolean; tone?: "warn" | "info" }> = [
            { text: `${stop.sequence}. ${stop.label}`, strong: true },
            { text: `${trip.trip_code}${stop.lot_code ? ` · ${stop.lot_code}` : ""}`, tone: "info" },
            {
              text: `Lấy: ${stop.net_weight_kg.toLocaleString("vi-VN")} kg · ${stop.crates} sọt`,
            },
          ];
          if (stop.eta_time) {
            popupLines.push({
              text: `Giờ đến: ${stop.eta_time}${stop.departure_time ? ` → Rời: ${stop.departure_time}` : ""}`,
            });
          }
          if (stop.feeder_transfer_required) {
            popupLines.push({
              text: `Hẻm nhỏ · Tăng bo ${stop.feeder_cost_vnd.toLocaleString("vi-VN")} đ`,
              tone: "warn",
            });
          }

          const popup = new ml.Popup({ offset: 18, closeButton: false }).setDOMContent(
            createPopupContent(popupLines),
          );

          const marker = new ml.Marker({ element: wrapper, anchor: "center" })
            .setLngLat([stopLng, stopLat])
            .setPopup(popup)
            .addTo(map);
          markersRef.current.push(marker);
        }
      });
    } else {
      for (const item of pendingMarkers) {
        if (item.kind === "factory") continue;
        extend(item.lng, item.lat);
        const wrapper = document.createElement("div");
        wrapper.style.zIndex = item.kind === "own_point" ? "2" : "1";

        const el = document.createElement("div");
        const isOwn = item.kind === "own_point";
        el.className = cn(
          "relative flex items-center justify-center rounded-full border-2 border-white font-mono text-[10px] font-bold text-white shadow-md",
          isOwn ? "size-8 bg-[#1b5e36]" : "size-7 bg-[#1d5b73]",
        );
        el.textContent = isOwn ? "ĐG" : "V";

        if (item.feederRequired) {
          const feederBadge = document.createElement("span");
          feederBadge.textContent = "TB";
          feederBadge.className =
            "absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-sm border border-white bg-[#b7791f] px-0.5 font-mono text-[8px] font-bold leading-none text-white";
          el.appendChild(feederBadge);
        }

        wrapper.appendChild(el);

        const lines: Array<{ text: string; strong?: boolean; tone?: "warn" | "info" }> = [
          { text: item.label, strong: true },
        ];
        if (item.sublabel) lines.push({ text: item.sublabel });
        if (isOwn) lines.push({ text: "Điểm gom của bạn", tone: "info" });
        if (item.feederRequired) lines.push({ text: "Cần tăng bo hẻm nhỏ", tone: "warn" });

        const popup = new ml.Popup({ offset: 16, closeButton: false }).setDOMContent(
          createPopupContent(lines),
        );

        const marker = new ml.Marker({ element: wrapper, anchor: "center" })
          .setLngLat([item.lng, item.lat])
          .setPopup(popup)
          .addTo(map);
        markersRef.current.push(marker);
      }
    }

    // Luôn gắn marker nhà máy đích (hoặc factory pending)
    const factoryToPin = destination
      ? {
          lat: destination.geo_lat,
          lng: destination.geo_lng,
          label: destination.name,
          sublabel: destination.province,
        }
      : pendingMarkers.find((m) => m.kind === "factory") ?? null;

    if (factoryToPin) {
      extend(factoryToPin.lng, factoryToPin.lat);
      const destWrapper = document.createElement("div");
      destWrapper.style.zIndex = "3";

      const destEl = document.createElement("div");
      destEl.className =
        "flex size-9 items-center justify-center rounded-md border-2 border-white bg-[#19261e] font-mono text-[10px] font-extrabold text-white shadow-lg";
      destEl.textContent = "NM";
      destEl.setAttribute("aria-label", `Nhà máy đích: ${factoryToPin.label}`);
      destWrapper.appendChild(destEl);

      const destPopup = new ml.Popup({ offset: 20, closeButton: false }).setDOMContent(
        createPopupContent([
          { text: factoryToPin.label, strong: true },
          ...(factoryToPin.sublabel ? [{ text: factoryToPin.sublabel, tone: "info" as const }] : []),
          { text: "Điểm đích giao hàng" },
        ]),
      );

      const destMarker = new ml.Marker({ element: destWrapper, anchor: "center" })
        .setLngLat([factoryToPin.lng, factoryToPin.lat])
        .setPopup(destPopup)
        .addTo(map);
      markersRef.current.push(destMarker);
    }

    if (hasPoint) {
      lastBoundsRef.current = bounds;
      const boundsKey =
        trips.length > 0
          ? `trips:${trips.map((t) => `${t.trip_code}:${t.road_distance_km}`).join(",")}|dest:${destination?.geo_lat ?? ""},${destination?.geo_lng ?? ""}`
          : `pending:${pendingMarkers.map((m) => `${m.id}:${m.lat},${m.lng}`).join(",")}|dest:${destination?.geo_lat ?? ""},${destination?.geo_lng ?? ""}`;

      if (boundsKey !== lastBoundsKeyRef.current) {
        lastBoundsKeyRef.current = boundsKey;
        const ne = bounds.getNorthEast();
        const sw = bounds.getSouthWest();
        const isSinglePoint =
          Math.abs(ne.lng - sw.lng) < 0.002 && Math.abs(ne.lat - sw.lat) < 0.002;
        if (isSinglePoint) {
          map.easeTo({ center: [ne.lng, ne.lat], zoom: 12, duration: 400 });
        } else {
          map.fitBounds(bounds, {
            padding: { top: 68, bottom: 68, left: 52, right: 52 },
            maxZoom: 13,
            duration: 450,
          });
        }
      }
    } else {
      lastBoundsRef.current = null;
      lastBoundsKeyRef.current = "";
    }
  }, [trips, activeTripCode, destination, pendingMarkers, mapReady]);

  function handleRefitBounds() {
    const map = mapRef.current;
    const bounds = lastBoundsRef.current;
    if (!map || !bounds) return;
    const ne = bounds.getNorthEast();
    const sw = bounds.getSouthWest();
    const isSinglePoint =
      Math.abs(ne.lng - sw.lng) < 0.002 && Math.abs(ne.lat - sw.lat) < 0.002;
    if (isSinglePoint) {
      map.easeTo({ center: [ne.lng, ne.lat], zoom: 12, duration: 350 });
    } else {
      map.fitBounds(bounds, {
        padding: { top: 68, bottom: 68, left: 52, right: 52 },
        maxZoom: 13,
        duration: 400,
      });
    }
  }

  return (
    <div className="relative h-[420px] min-h-[360px] w-full overflow-hidden bg-[#ece9dc] lg:h-full">
      <div ref={containerRef} className="h-full w-full" aria-label="Bản đồ VietMap gom chuyến" />

      {/* Bộ chuyển lớp bản đồ VietMap PNG + nút Vừa khung */}
      <div className="pointer-events-auto absolute left-3 top-3 z-20 flex flex-wrap items-center gap-0.5 rounded-lg border border-border bg-card/95 p-0.5 shadow-sm backdrop-blur-xs">
        <span className="inline-flex items-center gap-1 px-1.5 text-[11px] font-semibold text-heading">
          <Layers className="size-3.5 text-primary" aria-hidden="true" />
        </span>
        {(["tm", "lm"] as const).map((key) => {
          const active = styleId === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onStyleChange(key)}
              aria-pressed={active}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-surface-subtle hover:text-heading",
              )}
            >
              {VIETMAP_STYLE_LABELS[key]}
            </button>
          );
        })}
        <span className="mx-0.5 h-4 w-px bg-border" aria-hidden="true" />
        <button
          type="button"
          onClick={handleRefitBounds}
          title="Căn vừa khung tất cả điểm & tuyến"
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-heading transition-colors hover:bg-surface-subtle"
        >
          <Maximize2 className="size-3.5 text-primary" aria-hidden="true" />
          <span>Vừa khung</span>
        </button>
      </div>

      {/* Thông báo điểm lấy ẩn toạ độ */}
      {hiddenStopsNotice ? (
        <div
          role="status"
          className="pointer-events-auto absolute left-3 top-14 z-20 flex max-w-[calc(100%-64px)] items-start gap-2 rounded-lg border border-border bg-card/95 px-3 py-2 text-[11px] leading-snug text-heading shadow-sm backdrop-blur-xs sm:max-w-md"
        >
          <EyeOff className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span>{hiddenStopsNotice}</span>
        </div>
      ) : null}

      {/* Trạng thái chọn toạ độ trực tiếp trên bản đồ */}
      {pickMode !== "none" ? (
        <div
          role="status"
          className="pointer-events-none absolute left-1/2 top-14 z-20 -translate-x-1/2 rounded-full border border-sidebar-border bg-sidebar px-4 py-1.5 text-xs font-medium text-[#fffdf8] shadow-md"
        >
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <Crosshair className="size-3.5 text-[#f2bf56]" aria-hidden="true" />
            {pickMode === "pickup"
              ? "Bấm lên bản đồ để thêm điểm lấy hàng"
              : "Bấm lên bản đồ để dời vị trí nhà máy đích"}
          </span>
        </div>
      ) : null}

      {/* Chú giải nhỏ gọn + pill chuyển nhanh tuyến */}
      <div className="pointer-events-auto absolute bottom-3 left-3 z-20 flex max-w-[calc(100%-24px)] flex-wrap items-center gap-2 rounded-xl border border-border bg-card/95 px-3 py-2 text-[11px] font-medium text-heading shadow-sm backdrop-blur-xs">
        {trips.map((trip, tripIdx) => {
          const isActive = activeTripCode
            ? trip.trip_code === activeTripCode
            : tripIdx === 0;
          const color =
            trip.color_hex ||
            TRIP_PALETTE[tripIdx % TRIP_PALETTE.length] ||
            "#1f5c3a";
          return (
            <button
              key={trip.trip_code}
              type="button"
              onClick={() => onSelectTripRef.current?.(trip.trip_code)}
              aria-pressed={isActive}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                isActive
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-heading hover:bg-surface-subtle",
              )}
            >
              <span
                className="inline-block h-1.5 w-3.5 rounded-full"
                style={{ backgroundColor: color }}
                aria-hidden="true"
              />
              <span>
                {trip.trip_code} · {trip.total_crates} sọt
              </span>
            </button>
          );
        })}
        {trips.length > 0 ? <span className="h-3.5 w-px bg-border" aria-hidden="true" /> : null}
        <span className="inline-flex items-center gap-1">
          <span className="inline-block size-2.5 rounded-sm bg-[#19261e]" aria-hidden="true" />
          NM: Nhà máy
        </span>
        {trips.length === 0 ? (
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-full bg-[#1b5e36]" aria-hidden="true" />
            ĐG: Điểm gom của bạn
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1">
          <span className="inline-flex h-3.5 items-center rounded-sm bg-[#b7791f] px-1 font-mono text-[8px] font-bold text-white">
            TB
          </span>
          Hẻm nhỏ / tăng bo
        </span>
      </div>

      {/* Lỗi fallback nếu WebGL không sẵn sàng */}
      {mapError ? (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-card/95 p-6 text-center">
          <Navigation className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-semibold text-heading">Không tải được lớp bản đồ VietMap</p>
          <p className="max-w-md text-xs text-muted-foreground">{mapError}</p>
        </div>
      ) : null}

      {!mapReady && !mapError ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#f7f5ec]/85">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-heading shadow-sm">
            <MapPin className="size-4 animate-pulse text-primary" aria-hidden="true" />
            <span>Đang tải nền bản đồ VietMap…</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
