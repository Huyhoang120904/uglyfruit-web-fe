"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Database,
  FlaskConical,
  Leaf,
  Loader2,
  MapPin,
  Plus,
  Route,
  Sparkles,
  Trash2,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { CurrentLocationButton } from "@/components/location/current-location-button";
import { VnAddressFields } from "@/components/location/vn-address-fields";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatKg, formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  SANDBOX_DONG_NAI_PRESET,
  type ConsolidationDestination,
  type PlanConsolidationResponse,
  type RipenessProfile,
  type SandboxLotInput,
  type SourceMode,
  type VietMapStyle,
} from "@/app/(consolidation)/_schemas";
import {
  useConsolidationCandidates,
  usePlanConsolidation,
  useVietMapStatus,
} from "@/app/(consolidation)/_queries";
import {
  VietMapCanvas,
  type CanvasMarkerPoint,
  type MapPickMode,
} from "@/app/(consolidation)/consolidation/_components/vietmap-canvas";
import { ConsolidationTripDetails } from "@/app/(consolidation)/consolidation/_components/consolidation-trip-details";

const DEFAULT_CUSTOM_DESTINATION: ConsolidationDestination = {
  name: "Xưởng chế biến Biên Hòa (Giả định)",
  province: "Đồng Nai",
  geo_lat: 10.9447,
  geo_lng: 106.8243,
};

function formatPct(value: number): string {
  return `${value.toLocaleString("vi-VN", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  })}%`;
}

function routingProviderLabel(provider: string | null | undefined): string {
  switch (provider) {
    case "vietmap_v4":
      return "VietMap Route v4";
    case "osrm_fallback":
      return "OSRM Fallback";
    case "haversine_fallback":
      return "Haversine Fallback";
    default:
      return "Chưa chạy định tuyến";
  }
}

export function ConsolidationWorkbench() {
  const statusQuery = useVietMapStatus();
  const candidatesQuery = useConsolidationCandidates();
  const planMutation = usePlanConsolidation();

  const [mapStyle, setMapStyle] = useState<VietMapStyle>("tm");
  const [sourceMode, setSourceMode] = useState<SourceMode>("real_db");
  const [pickMode, setPickMode] = useState<MapPickMode>("none");

  // Lựa chọn chế độ Dữ liệu thực tế
  const [selectedFactoryId, setSelectedFactoryId] = useState<string | null>(null);
  const [selectedLotIds, setSelectedLotIds] = useState<string[] | null>(null);

  // Dữ liệu chế độ mô phỏng (không lưu vào đơn thực tế)
  const [sandboxDestination, setSandboxDestination] =
    useState<ConsolidationDestination>(DEFAULT_CUSTOM_DESTINATION);
  const [sandboxLots, setSandboxLots] = useState<SandboxLotInput[]>([]);
  const sandboxSeqRef = useRef(1);
  const [newLotFarm, setNewLotFarm] = useState("");
  const [newLotProvince, setNewLotProvince] = useState("Đồng Nai");
  const [newLotLat, setNewLotLat] = useState("10.9350");
  const [newLotLng, setNewLotLng] = useState("107.2450");
  const [newLotKg, setNewLotKg] = useState("400");
  const [newLotCrates, setNewLotCrates] = useState("20");
  const [newLotFeeder, setNewLotFeeder] = useState(false);

  // Tham số lập kế hoạch chung
  const [ripenessProfile, setRipenessProfile] =
    useState<RipenessProfile>("soft_ripe");
  const [targetArrivalTime, setTargetArrivalTime] = useState("08:00");
  const [maxStopsPerTrip, setMaxStopsPerTrip] = useState(3);
  const [includeCrateReturnFee, setIncludeCrateReturnFee] = useState(true);

  const [planResult, setPlanResult] =
    useState<PlanConsolidationResponse | null>(null);
  const [activeTripCode, setActiveTripCode] = useState<string | null>(null);

  const candidates = candidatesQuery.data;
  const factories = useMemo(() => candidates?.factories ?? [], [candidates?.factories]);
  const realLots = useMemo(() => candidates?.lots ?? [], [candidates?.lots]);
  const ownPoint = candidates?.own_collection_point ?? null;

  const effectiveFactoryId =
    selectedFactoryId && factories.some((f) => f.id === selectedFactoryId)
      ? selectedFactoryId
      : (factories[0]?.id ?? "");

  const effectiveLotIds = useMemo(() => {
    if (selectedLotIds === null) return realLots.map((l) => l.id);
    const validSet = new Set(realLots.map((l) => l.id));
    return selectedLotIds.filter((id) => validSet.has(id));
  }, [selectedLotIds, realLots]);

  const effectiveActiveTripCode = useMemo(() => {
    if (!planResult || planResult.trips.length === 0) return null;
    if (
      activeTripCode &&
      planResult.trips.some((t) => t.trip_code === activeTripCode)
    ) {
      return activeTripCode;
    }
    return planResult.trips[0]?.trip_code ?? null;
  }, [planResult, activeTripCode]);

  const activeTrip = useMemo(() => {
    if (!planResult || !effectiveActiveTripCode) return null;
    return (
      planResult.trips.find((t) => t.trip_code === effectiveActiveTripCode) ??
      null
    );
  }, [planResult, effectiveActiveTripCode]);

  const selectedRealFactory = useMemo(
    () => factories.find((f) => f.id === effectiveFactoryId) ?? null,
    [factories, effectiveFactoryId],
  );

  // Điểm hiển thị trên bản đồ trước khi có kết quả chuyến (luôn ghim own_collection_point dù 0 lô/xưởng)
  const pendingMarkers = useMemo<CanvasMarkerPoint[]>(() => {
    const markers: CanvasMarkerPoint[] = [];

    if (sourceMode === "real_db") {
      if (
        ownPoint &&
        typeof ownPoint.geo_lat === "number" &&
        typeof ownPoint.geo_lng === "number"
      ) {
        markers.push({
          id: `own-${ownPoint.id}`,
          label: ownPoint.name,
          sublabel: [ownPoint.commune, ownPoint.province]
            .filter(Boolean)
            .join(", "),
          lat: ownPoint.geo_lat,
          lng: ownPoint.geo_lng,
          kind: "own_point",
          feederRequired: ownPoint.feeder_transfer_required,
        });
      }

      for (const lot of realLots) {
        if (
          typeof lot.geo_lat === "number" &&
          typeof lot.geo_lng === "number" &&
          effectiveLotIds.includes(lot.id)
        ) {
          markers.push({
            id: `lot-${lot.id}`,
            label: lot.farm_name,
            sublabel: `${lot.lot_code} · ${lot.available_weight_kg.toLocaleString("vi-VN")} kg`,
            lat: lot.geo_lat,
            lng: lot.geo_lng,
            kind: "lot",
            feederRequired: lot.feeder_transfer_required,
          });
        }
      }

      if (
        selectedRealFactory &&
        typeof selectedRealFactory.geo_lat === "number" &&
        typeof selectedRealFactory.geo_lng === "number"
      ) {
        markers.push({
          id: `factory-${selectedRealFactory.id}`,
          label: selectedRealFactory.name,
          sublabel: selectedRealFactory.province,
          lat: selectedRealFactory.geo_lat,
          lng: selectedRealFactory.geo_lng,
          kind: "factory",
        });
      }
    } else {
      for (const lot of sandboxLots) {
        markers.push({
          id: `sim-${lot.lot_code}`,
          label: lot.farm_name,
          sublabel: `${lot.lot_code} · ${lot.declared_weight_kg.toLocaleString("vi-VN")} kg · ${lot.crates_total} sọt`,
          lat: lot.geo_lat,
          lng: lot.geo_lng,
          kind: "sandbox_lot",
          feederRequired: Boolean(lot.feeder_transfer_required),
        });
      }
    }

    return markers;
  }, [sourceMode, ownPoint, realLots, effectiveLotIds, selectedRealFactory, sandboxLots]);

  const mapDestination = useMemo<ConsolidationDestination | null>(() => {
    if (planResult) return planResult.destination;
    if (sourceMode === "sandbox") return sandboxDestination;
    if (
      selectedRealFactory &&
      typeof selectedRealFactory.geo_lat === "number" &&
      typeof selectedRealFactory.geo_lng === "number"
    ) {
      return {
        name: selectedRealFactory.name,
        province: selectedRealFactory.province,
        geo_lat: selectedRealFactory.geo_lat,
        geo_lng: selectedRealFactory.geo_lng,
      };
    }
    return null;
  }, [planResult, sourceMode, sandboxDestination, selectedRealFactory]);

  const showOsrmDisclosure =
    (statusQuery.data && !statusQuery.data.services_key_configured) ||
    planResult?.routing_provider === "osrm_fallback" ||
    Boolean(planResult?.vietmap_routing_warning);

  function handleSwitchMode(next: SourceMode) {
    setSourceMode(next);
    setPickMode("none");
    setPlanResult(null);
    setActiveTripCode(null);
  }

  function handleLoadDongNaiPreset() {
    setSourceMode("sandbox");
    setPickMode("none");
    setSandboxDestination({ ...SANDBOX_DONG_NAI_PRESET.destination });
    setSandboxLots(SANDBOX_DONG_NAI_PRESET.lots.map((l) => ({ ...l })));
    setRipenessProfile("soft_ripe");
    setTargetArrivalTime("08:00");
    setMaxStopsPerTrip(3);
    setIncludeCrateReturnFee(true);
    setPlanResult(null);
    setActiveTripCode(null);
    toast.info("Đã nạp kịch bản mẫu 6 vựa Đồng Nai", {
      description:
        "Dữ liệu mô phỏng thử nghiệm (3.220 kg / 161 sọt) — không lưu vào đơn thực tế.",
    });
  }

  function generateUniqueSandboxCode(prefix: "MAP" | "USR"): {
    code: string;
    seq: number;
  } {
    const existing = new Set(sandboxLots.map((item) => item.lot_code));
    let seq = sandboxSeqRef.current;
    let candidate = `SIM-${prefix}-${String(seq).padStart(2, "0")}`;
    while (existing.has(candidate)) {
      seq += 1;
      candidate = `SIM-${prefix}-${String(seq).padStart(2, "0")}`;
    }
    sandboxSeqRef.current = seq + 1;
    return { code: candidate, seq };
  }

  function handleMapPick(coords: { lat: number; lng: number }) {
    if (sourceMode !== "sandbox") return;

    if (pickMode === "destination") {
      setSandboxDestination((prev) => ({
        ...prev,
        geo_lat: coords.lat,
        geo_lng: coords.lng,
      }));
      setPlanResult(null);
      setPickMode("none");
      toast.success(`Đã dời nhà máy đích tới (${coords.lat}, ${coords.lng})`);
      return;
    }

    if (pickMode === "pickup") {
      const { code, seq } = generateUniqueSandboxCode("MAP");
      setSandboxLots((prev) => [
        ...prev,
        {
          lot_code: code,
          farm_name: `Vựa mô phỏng #${seq}`,
          province: "Đồng Nai",
          geo_lat: coords.lat,
          geo_lng: coords.lng,
          declared_weight_kg: 400,
          crates_total: 20,
          cultivar: "xoai_keo",
          truck_2t_accessible: true,
          feeder_transfer_required: false,
          estimated_feeder_cost_vnd: 0,
        },
      ]);
      setPlanResult(null);
      setPickMode("none");
      toast.success(`Đã thêm ${code} tại (${coords.lat}, ${coords.lng})`);
    }
  }

  function handleAddSandboxLot() {
    const kg = Number.parseFloat(newLotKg);
    const crates = Number.parseInt(newLotCrates, 10);
    const lat = Number.parseFloat(newLotLat);
    const lng = Number.parseFloat(newLotLng);

    if (!newLotFarm.trim() || !Number.isFinite(kg) || kg <= 0 || !Number.isFinite(crates) || crates <= 0) {
      toast.error("Vui lòng nhập tên vựa, số kg và số sọt hợp lệ.");
      return;
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      toast.error("Toạ độ vĩ độ / kinh độ không hợp lệ.");
      return;
    }

    const { code } = generateUniqueSandboxCode("USR");
    setSandboxLots((prev) => [
      ...prev,
      {
        lot_code: code,
        farm_name: newLotFarm.trim(),
        province: newLotProvince.trim() || "Đồng Nai",
        geo_lat: lat,
        geo_lng: lng,
        declared_weight_kg: kg,
        crates_total: crates,
        cultivar: "xoai_keo",
        truck_2t_accessible: !newLotFeeder,
        feeder_transfer_required: newLotFeeder,
        estimated_feeder_cost_vnd: newLotFeeder ? 150000 : 0,
      },
    ]);
    setNewLotFarm("");
    setPlanResult(null);
  }

  function handleRemoveSandboxLot(lotCode: string) {
    setSandboxLots((prev) => prev.filter((item) => item.lot_code !== lotCode));
    setPlanResult(null);
  }

  function handleToggleSandboxFeeder(lotCode: string) {
    setSandboxLots((prev) =>
      prev.map((item) => {
        if (item.lot_code !== lotCode) return item;
        const nextFeeder = !item.feeder_transfer_required;
        return {
          ...item,
          feeder_transfer_required: nextFeeder,
          truck_2t_accessible: !nextFeeder,
          estimated_feeder_cost_vnd: nextFeeder ? 150000 : 0,
        };
      }),
    );
    setPlanResult(null);
  }

  function handleToggleRealLot(lotId: string) {
    setSelectedLotIds((prev) => {
      const base = prev === null ? realLots.map((l) => l.id) : prev;
      return base.includes(lotId)
        ? base.filter((id) => id !== lotId)
        : [...base, lotId];
    });
    setPlanResult(null);
  }

  async function handleRunPlan() {
    try {
      if (sourceMode === "real_db") {
        if (!effectiveFactoryId || effectiveLotIds.length === 0) {
          toast.error("Chưa đủ dữ liệu thật để gom chuyến", {
            description:
              "Cần tối thiểu 1 nhà máy có toạ độ và 1 lô hàng khả dụng, hoặc chuyển sang chế độ Sandbox.",
          });
          return;
        }

        const result = await planMutation.mutateAsync({
          source_mode: "real_db",
          factory_id: effectiveFactoryId,
          lot_ids: effectiveLotIds,
          ripeness_profile: ripenessProfile,
          target_arrival_time: targetArrivalTime,
          vehicle_payload_kg: 2000,
          max_stops_per_trip: maxStopsPerTrip,
          include_empty_crate_return_fee: includeCrateReturnFee,
        });
        setPlanResult(result);
        setActiveTripCode(result.trips[0]?.trip_code ?? null);
        return;
      }

      if (sandboxLots.length === 0) {
        toast.error("Chưa có điểm lấy hàng mô phỏng", {
          description:
            "Bấm 'Nạp kịch bản mẫu 6 vựa Đồng Nai' hoặc thêm điểm trên bản đồ.",
        });
        return;
      }

      const result = await planMutation.mutateAsync({
        source_mode: "sandbox",
        destination: sandboxDestination,
        sandbox_lots: sandboxLots,
        ripeness_profile: ripenessProfile,
        target_arrival_time: targetArrivalTime,
        vehicle_payload_kg: 2000,
        max_stops_per_trip: maxStopsPerTrip,
        include_empty_crate_return_fee: includeCrateReturnFee,
      });
      setPlanResult(result);
      setActiveTripCode(result.trips[0]?.trip_code ?? null);
    } catch {
      // Lỗi đã được hiển thị qua toast trong usePlanConsolidation().onError
    }
  }

  const canSubmit =
    !planMutation.isPending &&
    (sourceMode === "sandbox"
      ? sandboxLots.length > 0
      : Boolean(effectiveFactoryId) && effectiveLotIds.length > 0);

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:overflow-hidden">
      {/* Thanh trạng thái VietMap + cảnh báo HTTP 423 trung thực */}
      <div className="shrink-0 border-b border-border bg-card px-3 py-2 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                statusQuery.data?.tilemap_configured
                  ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                  : statusQuery.isLoading
                    ? "border-border bg-surface-subtle text-muted-foreground"
                    : "border-status-warn-border bg-status-warn-bg text-status-warn",
              )}
            >
              <span
                className={cn(
                  "inline-block size-2 rounded-full",
                  statusQuery.data?.tilemap_configured
                    ? "bg-status-ok"
                    : "bg-status-warn",
                )}
                aria-hidden="true"
              />
              {statusQuery.data?.tilemap_configured
                ? "VietMap Tilemap: Live (tm/lm)"
                : statusQuery.isLoading
                  ? "Đang kiểm tra VietMap…"
                  : "VietMap Tilemap: Chưa cấu hình"}
            </span>

            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                (planResult?.routing_provider ??
                  (statusQuery.data?.services_key_configured
                    ? "vietmap_v4"
                    : "osrm_fallback")) === "vietmap_v4"
                  ? "border-status-info-border bg-status-info-bg text-status-info"
                  : "border-status-warn-border bg-status-warn-bg text-status-warn",
              )}
            >
              <Route className="size-3" aria-hidden="true" />
              Định tuyến:{" "}
              {routingProviderLabel(
                planResult?.routing_provider ??
                  (statusQuery.data?.services_key_configured
                    ? "vietmap_v4"
                    : "osrm_fallback"),
              )}
            </span>

            <span className="text-[11px] text-muted-foreground tabular-nums">
              Cache tuyến: {statusQuery.data?.cached_snapshots_count ?? 0} bản ghi
              {planResult
                ? ` · Hit: ${planResult.cache_hits} / Gọi live: ${planResult.live_api_calls}`
                : ""}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              {sourceMode === "real_db"
                ? "Nguồn: Dữ liệu thực tế"
                : "Nguồn: Mô phỏng"}
            </span>
          </div>
        </div>

        {showOsrmDisclosure ? (
          <div
            role="status"
            className="mt-2 flex items-start gap-2 rounded-md border border-status-warn-border bg-status-warn-bg px-3 py-1.5 text-[11px] leading-snug text-status-warn"
          >
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <p className="min-w-0">
              <span className="font-bold">Chế độ OSRM Fallback đang bật: </span>
              {planResult?.vietmap_routing_warning ||
                "Khoá VietMap hiện tại chỉ mở Tilemap PNG (HTTP 423 trên Route v4 / Matrix / TSP). Khoảng cách & tuyến đường bộ đang dùng OSRM nên chưa bao gồm phí cầu đường BOT và dữ liệu cấm tải trực tiếp từ VietMap. Thêm VIETMAP_SERVICES_KEY trên backend để mở khóa Route v4 + BOT."}
            </p>
          </div>
        ) : null}
      </div>

      {/* Bố cục Split Pane 2D CSS Grid — không dùng 100vw */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(440px,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        {/* Cột trái: Bản đồ VietMap */}
        <section
          aria-label="Không gian bản đồ VietMap"
          className="min-h-[380px] min-w-0 lg:h-full lg:min-h-0"
        >
          <VietMapCanvas
            styleId={mapStyle}
            onStyleChange={setMapStyle}
            pickMode={sourceMode === "sandbox" ? pickMode : "none"}
            onMapPick={handleMapPick}
            trips={planResult?.trips ?? []}
            activeTripCode={effectiveActiveTripCode}
            onSelectTrip={(code) => setActiveTripCode(code)}
            destination={mapDestination}
            pendingMarkers={pendingMarkers}
          />
        </section>

        {/* Cột phải: Bảng điều khiển & Kết quả gom chuyến */}
        <aside
          aria-label="Bảng cấu hình và kết quả tự gom chuyến"
          className="min-h-0 min-w-0 space-y-4 overflow-y-auto overscroll-contain border-t border-border bg-background p-3 [scrollbar-gutter:stable] sm:p-4 lg:border-l lg:border-t-0"
        >
          {/* Bộ chuyển chế độ nguồn dữ liệu */}
          <div className="grid grid-cols-2 gap-0.5 rounded-lg border border-border bg-surface-subtle p-0.5">
            <button
              type="button"
              onClick={() => handleSwitchMode("real_db")}
              aria-pressed={sourceMode === "real_db"}
              className={cn(
                "flex h-8 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                sourceMode === "real_db"
                  ? "bg-card text-heading shadow-xs"
                  : "text-muted-foreground hover:text-heading",
              )}
            >
              <Database className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Dữ liệu thực tế</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode("sandbox")}
              aria-pressed={sourceMode === "sandbox"}
              className={cn(
                "flex h-8 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                sourceMode === "sandbox"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-heading",
              )}
            >
              <FlaskConical className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Mô phỏng gom chuyến</span>
            </button>
          </div>

          {/* Nội dung theo từng chế độ */}
          {sourceMode === "real_db" ? (
            <section className="space-y-3 rounded-lg border border-border bg-card p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-sm font-semibold text-heading">
                  Chọn lô &amp; nhà máy thực tế
                </h2>
                {ownPoint ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-status-ok-border bg-status-ok-bg px-2.5 py-0.5 text-[11px] font-medium text-status-ok">
                    <MapPin className="size-3" aria-hidden="true" />
                    Đã ghim: {ownPoint.name}
                  </span>
                ) : null}
              </div>

              {candidatesQuery.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              ) : candidatesQuery.isError ? (
                <div className="rounded-xl border border-status-err-border bg-status-err-bg p-3 text-xs text-status-err">
                  <p className="font-semibold">Không tải được dữ liệu gom chuyến</p>
                  <p className="mt-1">
                    {candidatesQuery.error instanceof Error
                      ? candidatesQuery.error.message
                      : "Kiểm tra kết nối API."}
                  </p>
                </div>
              ) : factories.length === 0 || realLots.length === 0 ? (
                <div className="space-y-2.5 rounded-xl border border-border-subtle bg-surface-subtle p-3.5 text-xs">
                  <p className="font-semibold text-heading">
                    Chưa đủ dữ liệu thực tế để tự động gom chuyến
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
                    <li>
                      Nhà máy chế biến có toạ độ:{" "}
                      <strong className="font-semibold text-heading tabular-nums">
                        {factories.length}
                      </strong>
                    </li>
                    <li>
                      Lô hàng đủ điều kiện:{" "}
                      <strong className="font-semibold text-heading tabular-nums">
                        {realLots.length}
                      </strong>
                    </li>
                    {ownPoint ? (
                      <li className="text-status-ok">
                        Điểm gom của bạn (<strong className="font-mono">{ownPoint.point_code}</strong> ·{" "}
                        {ownPoint.province}) đã được ghim trực tiếp trên bản đồ VietMap.
                      </li>
                    ) : (
                      <li>Tài khoản chưa có điểm gom có toạ độ GPS.</li>
                    )}
                  </ul>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleLoadDongNaiPreset}
                    className="h-8.5 w-full gap-1.5 rounded-md text-xs font-medium"
                  >
                    <FlaskConical className="size-3.5" aria-hidden="true" />
                    Chuyển sang Mô phỏng (6 vựa Đồng Nai)
                  </Button>
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    <Label htmlFor="real-factory-select" className="text-xs font-bold">
                      Nhà máy đích
                    </Label>
                    <Select
                      value={effectiveFactoryId}
                      onValueChange={(value) => {
                        setSelectedFactoryId(value);
                        setPlanResult(null);
                      }}
                    >
                      <SelectTrigger id="real-factory-select" className="h-9 text-xs">
                        <SelectValue placeholder="Chọn nhà máy chế biến" />
                      </SelectTrigger>
                      <SelectContent>
                        {factories.map((factory) => (
                          <SelectItem key={factory.id} value={factory.id}>
                            {factory.name} ({factory.province})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-heading">
                      Chọn lô hàng tham gia gom ({effectiveLotIds.length}/{realLots.length})
                    </p>
                    <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                      {realLots.map((lot) => {
                        const checked = effectiveLotIds.includes(lot.id);
                        return (
                          <label
                            key={lot.id}
                            className={cn(
                              "flex cursor-pointer items-start gap-2 rounded-md border px-2.5 py-2 text-xs transition-colors",
                              checked
                                ? "border-primary bg-accent-soft"
                                : "border-border-subtle bg-card hover:bg-surface-subtle",
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleRealLot(lot.id)}
                              className="mt-0.5 size-3.5 accent-primary"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <span className="font-bold text-heading">
                                  {lot.farm_name}
                                </span>
                                <span className="font-mono text-[10px] font-semibold text-accent-ink">
                                  {lot.lot_code}
                                </span>
                              </div>
                              <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
                                {lot.available_weight_kg.toLocaleString("vi-VN")} kg ·{" "}
                                {lot.crates_total ?? "?"} sọt · {lot.province}
                                {lot.feeder_transfer_required ? " · Tăng bo" : ""}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </section>
          ) : (
            <section className="space-y-3 rounded-lg border border-border bg-card p-3.5">
              {/* Banner nhãn mô phỏng bắt buộc */}
              <div className="flex items-start gap-2 rounded-lg border border-accent-border bg-accent-soft px-3 py-2 text-[11px] text-accent-ink">
                <FlaskConical className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <p className="min-w-0 font-medium">
                  Chế độ mô phỏng thử nghiệm — kết quả không lưu vào đơn thực tế.
                </p>
              </div>

              {/* Nút nạp nhanh 6 vựa Đồng Nai */}
              <Button
                type="button"
                variant="outline"
                onClick={handleLoadDongNaiPreset}
                className="h-8.5 w-full gap-1.5 rounded-md border-primary/35 bg-accent-soft text-xs font-medium text-accent-ink hover:bg-primary hover:text-primary-foreground"
              >
                <Sparkles className="size-3.5" aria-hidden="true" />
                Nạp kịch bản mẫu 6 vựa Đồng Nai
              </Button>

              {/* Nhà máy đích + pick trên bản đồ */}
              <div className="space-y-2 rounded-md border border-border-subtle bg-surface-subtle p-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-heading">Nhà máy đích</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <CurrentLocationButton
                      label="Vị trí hiện tại"
                      className="h-7 px-2 text-[11px]"
                      onLocated={(result) => {
                        setSandboxDestination((prev) => ({
                          ...prev,
                          province: result.province?.name ?? prev.province,
                          geo_lat: Number(result.lat.toFixed(5)),
                          geo_lng: Number(result.lng.toFixed(5)),
                        }));
                        setPlanResult(null);
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant={pickMode === "destination" ? "default" : "outline"}
                      onClick={() =>
                        setPickMode((prev) =>
                          prev === "destination" ? "none" : "destination",
                        )
                      }
                      className="h-7 gap-1 px-2 text-[11px] font-semibold"
                    >
                      <Crosshair className="size-3" aria-hidden="true" />
                      {pickMode === "destination"
                        ? "Đang chọn trên bản đồ…"
                        : "Dời bằng bản đồ"}
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Input
                    value={sandboxDestination.name}
                    onChange={(e) => {
                      setSandboxDestination((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }));
                      setPlanResult(null);
                    }}
                    placeholder="Tên nhà máy đích"
                    aria-label="Tên nhà máy đích"
                    className="h-8 text-xs sm:col-span-2"
                  />
                  <Input
                    type="number"
                    step="0.0001"
                    value={sandboxDestination.geo_lat}
                    onChange={(e) => {
                      const val = Number.parseFloat(e.target.value);
                      if (Number.isFinite(val)) {
                        setSandboxDestination((prev) => ({ ...prev, geo_lat: val }));
                        setPlanResult(null);
                      }
                    }}
                    aria-label="Vĩ độ nhà máy đích"
                    className="h-8 font-mono text-xs tabular-nums"
                  />
                  <Input
                    type="number"
                    step="0.0001"
                    value={sandboxDestination.geo_lng}
                    onChange={(e) => {
                      const val = Number.parseFloat(e.target.value);
                      if (Number.isFinite(val)) {
                        setSandboxDestination((prev) => ({ ...prev, geo_lng: val }));
                        setPlanResult(null);
                      }
                    }}
                    aria-label="Kinh độ nhà máy đích"
                    className="h-8 font-mono text-xs tabular-nums"
                  />
                </div>
              </div>

              {/* Thêm điểm lấy hàng */}
              <div className="space-y-2 rounded-md border border-border-subtle bg-surface-subtle p-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-heading">
                    Điểm lấy hàng ({sandboxLots.length})
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <CurrentLocationButton
                      label="Vị trí hiện tại"
                      className="h-7 px-2 text-[11px]"
                      onLocated={(result) => {
                        setNewLotLat(result.lat.toFixed(5));
                        setNewLotLng(result.lng.toFixed(5));
                        if (result.province) {
                          setNewLotProvince(result.province.name);
                        }
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant={pickMode === "pickup" ? "default" : "outline"}
                      onClick={() =>
                        setPickMode((prev) => (prev === "pickup" ? "none" : "pickup"))
                      }
                      className="h-7 gap-1 px-2 text-[11px] font-semibold"
                    >
                      <Crosshair className="size-3" aria-hidden="true" />
                      {pickMode === "pickup"
                        ? "Đang chọn trên bản đồ…"
                        : "Thêm bằng bản đồ"}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-6">
                  <div className="col-span-2 space-y-1 sm:col-span-3">
                    <Label htmlFor="sandbox-lot-farm" className="text-[11px]">Tên vựa</Label>
                    <Input
                      id="sandbox-lot-farm"
                      value={newLotFarm}
                      onChange={(e) => setNewLotFarm(e.target.value)}
                      placeholder="Tên vựa"
                      aria-label="Tên vựa mới"
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <VnAddressFields
                      provinceId="sandbox-lot-province"
                      provinceLabel="Tỉnh / Thành phố"
                      provinceRequired={false}
                      provinceValue={newLotProvince}
                      showWard={false}
                      compact={true}
                      onProvinceChange={(name) => setNewLotProvince(name)}
                    />
                  </div>
                  <Input
                    type="number"
                    step="0.0001"
                    value={newLotLat}
                    onChange={(e) => setNewLotLat(e.target.value)}
                    placeholder="Lat"
                    aria-label="Vĩ độ điểm lấy"
                    className="h-8 font-mono text-xs sm:col-span-2"
                  />
                  <Input
                    type="number"
                    step="0.0001"
                    value={newLotLng}
                    onChange={(e) => setNewLotLng(e.target.value)}
                    placeholder="Lng"
                    aria-label="Kinh độ điểm lấy"
                    className="h-8 font-mono text-xs sm:col-span-2"
                  />
                  <Input
                    type="number"
                    min="1"
                    value={newLotKg}
                    onChange={(e) => setNewLotKg(e.target.value)}
                    placeholder="kg"
                    aria-label="Khối lượng kg"
                    className="h-8 font-mono text-xs"
                  />
                  <Input
                    type="number"
                    min="1"
                    value={newLotCrates}
                    onChange={(e) => setNewLotCrates(e.target.value)}
                    placeholder="sọt"
                    aria-label="Số sọt"
                    className="h-8 font-mono text-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={newLotFeeder}
                      onChange={(e) => setNewLotFeeder(e.target.checked)}
                      className="size-3.5 accent-[#b7791f]"
                    />
                    Hẻm nhỏ (tăng bo 150k)
                  </label>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={handleAddSandboxLot}
                    className="h-7 gap-1 px-2.5 text-[11px] font-bold"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    Thêm vựa
                  </Button>
                </div>

                {/* Danh sách điểm sandbox */}
                {sandboxLots.length > 0 ? (
                  <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
                    {sandboxLots.map((lot) => (
                      <div
                        key={lot.lot_code}
                        className="flex items-center justify-between gap-2 rounded-md border border-border-subtle bg-card px-2 py-1.5 text-[11px]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[10px] font-bold text-accent-ink">
                              {lot.lot_code}
                            </span>
                            <span className="truncate font-semibold text-heading">
                              {lot.farm_name}
                            </span>
                          </div>
                          <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
                            {lot.declared_weight_kg} kg · {lot.crates_total} sọt · (
                            {lot.geo_lat.toFixed(4)}, {lot.geo_lng.toFixed(4)})
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggleSandboxFeeder(lot.lot_code)}
                            title="Bật/tắt xe tăng bo hẻm nhỏ"
                            className={cn(
                              "rounded-sm border px-1.5 py-0.5 font-mono text-[9px] font-bold transition-colors",
                              lot.feeder_transfer_required
                                ? "border-status-warn-border bg-status-warn-bg text-status-warn"
                                : "border-border text-muted-foreground hover:text-heading",
                            )}
                          >
                            {lot.feeder_transfer_required ? "TB 150k" : "2T OK"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveSandboxLot(lot.lot_code)}
                            aria-label={`Xoá ${lot.farm_name}`}
                            className="rounded-sm p-1 text-muted-foreground transition-colors hover:bg-status-err-bg hover:text-status-err"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-2 text-center text-[11px] text-muted-foreground">
                    Chưa có điểm lấy nào. Nạp kịch bản mẫu 6 vựa Đồng Nai hoặc thêm trực tiếp trên bản đồ.
                  </p>
                )}
              </div>
            </section>
          )}

          {/* Tham số thuật toán & nút chạy */}
          <section className="space-y-3 rounded-lg border border-border bg-card p-3.5">
            <h2 className="font-heading text-sm font-semibold text-heading">
              Ràng buộc &amp; tham số gom chuyến 2T
            </h2>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="ripeness-profile" className="text-xs font-medium">
                  Hồ sơ độ chín (trần xếp tầng sọt)
                </Label>
                <Select
                  value={ripenessProfile}
                  onValueChange={(value) => {
                    setRipenessProfile(value as RipenessProfile);
                    setPlanResult(null);
                  }}
                >
                  <SelectTrigger id="ripeness-profile" className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="soft_ripe">
                      Chín mềm (tối đa 84 sọt / 3 tầng)
                    </SelectItem>
                    <SelectItem value="firm">
                      Hườm / Cứng (4 tầng xếp)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="target-arrival" className="text-xs font-medium">
                  Giờ đến xưởng mục tiêu
                </Label>
                <Input
                  id="target-arrival"
                  type="time"
                  value={targetArrivalTime}
                  onChange={(e) => {
                    setTargetArrivalTime(e.target.value);
                    setPlanResult(null);
                  }}
                  className="h-9 text-xs tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="max-stops" className="text-xs font-medium">
                  Số điểm đón tối đa / xe
                </Label>
                <Select
                  value={String(maxStopsPerTrip)}
                  onValueChange={(val) => {
                    setMaxStopsPerTrip(Number.parseInt(val, 10));
                    setPlanResult(null);
                  }}
                >
                  <SelectTrigger id="max-stops" className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 điểm / xe</SelectItem>
                    <SelectItem value="2">2 điểm / xe</SelectItem>
                    <SelectItem value="3">3 điểm / xe (khuyến nghị)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-heading">
              <input
                type="checkbox"
                checked={includeCrateReturnFee}
                onChange={(e) => {
                  setIncludeCrateReturnFee(e.target.checked);
                  setPlanResult(null);
                }}
                className="size-4 accent-primary"
              />
              <span>Bao gồm phí hoàn trả sọt rỗng (100.000 đ / vựa)</span>
            </label>

            <Button
              type="button"
              onClick={() => void handleRunPlan()}
              disabled={!canSubmit}
              className="h-9 w-full gap-1.5 rounded-md bg-primary text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
            >
              {planMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Đang tính tuyến &amp; gom chuyến…
                </>
              ) : (
                <>
                  <Route className="size-4" aria-hidden="true" />
                  Tự động gom chuyến
                </>
              )}
            </Button>
          </section>

          {/* Kết quả gom chuyến */}
          {planResult ? (
            <section aria-label="Kết quả gom chuyến" className="space-y-3">
              {/* Disclaimer BOT & dữ liệu mô phỏng */}
              <div className="rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
                <div className="flex flex-wrap items-center gap-1.5 pb-1">
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[10px] font-medium",
                      planResult.summary.includes_bot_toll
                        ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                        : "border-status-warn-border bg-status-warn-bg text-status-warn",
                    )}
                  >
                    {planResult.summary.includes_bot_toll
                      ? "Đã gồm ước tính phí BOT"
                      : "Chưa gồm phí cầu đường BOT"}
                  </span>
                  {planResult.is_simulated_data ? (
                    <span className="rounded-full border border-accent-border bg-accent-soft px-2.5 py-0.5 text-[10px] font-medium text-accent-ink">
                      Chế độ mô phỏng
                    </span>
                  ) : null}
                </div>
                <p>{planResult.summary.disclosure_note}</p>
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border-subtle">
                <div className="bg-card p-3">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Chuyến xe 2T
                  </p>
                  <p className="mt-0.5 font-heading text-[17px] font-semibold text-heading tabular-nums">
                    {planResult.summary.total_trips}{" "}
                    <span className="text-xs font-medium text-muted-foreground">
                      chuyến ({planResult.summary.total_lots} lô)
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    {formatKg(planResult.summary.total_net_kg)} ·{" "}
                    {planResult.summary.total_crates} sọt
                  </p>
                </div>

                <div className="bg-card p-3">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Km đường bộ tiết kiệm
                  </p>
                  <p className="mt-0.5 font-heading text-[17px] font-semibold text-accent-ink tabular-nums">
                    -{planResult.summary.distance_saved_km.toLocaleString("vi-VN")}{" "}
                    <span className="text-xs font-medium">km</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    {planResult.summary.consolidated_total_distance_km.toLocaleString("vi-VN")}{" "}
                    vs {planResult.summary.solo_total_distance_km.toLocaleString("vi-VN")} km
                  </p>
                </div>

                <div className="bg-card p-3">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Tổng cước &amp; tiết kiệm
                  </p>
                  <p className="mt-0.5 font-heading text-[17px] font-semibold text-status-ok tabular-nums">
                    -{formatPct(planResult.summary.total_savings_pct)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    {formatVnd(planResult.summary.consolidated_total_cost_vnd)} (giảm{" "}
                    {formatVnd(planResult.summary.total_savings_vnd)})
                  </p>
                </div>

                <div className="bg-card p-3">
                  <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                    <Leaf className="size-3 text-status-ok" aria-hidden="true" />
                    CO₂e ước tính
                  </p>
                  <p className="mt-0.5 font-heading text-[17px] font-semibold text-status-ok tabular-nums">
                    -{formatPct(planResult.summary.co2_saved_pct)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    {planResult.summary.estimated_co2_consolidated_kg.toLocaleString("vi-VN")}{" "}
                    vs {planResult.summary.estimated_co2_solo_kg.toLocaleString("vi-VN")} kg
                  </p>
                </div>
              </div>

              {/* Thẻ từng chuyến (click để highlight trên bản đồ) */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Danh sách chuyến xe (chọn để xem tuyến trên bản đồ)
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {planResult.trips.map((trip) => {
                    const selected = trip.trip_code === effectiveActiveTripCode;
                    const exceeds = trip.stacking_status === "exceeds_soft_ripe_limit";
                    return (
                      <button
                        key={trip.trip_code}
                        type="button"
                        onClick={() => setActiveTripCode(trip.trip_code)}
                        aria-pressed={selected}
                        className={cn(
                          "flex flex-col gap-1 rounded-lg border bg-card p-2.5 text-left transition-all",
                          selected
                            ? "border-primary ring-2 ring-primary/15"
                            : "border-border hover:border-primary/45",
                        )}
                        style={{
                          borderLeftWidth: 4,
                          borderLeftColor: trip.color_hex,
                        }}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-heading text-xs font-semibold text-heading">
                            <Truck className="size-3.5" aria-hidden="true" />
                            {trip.trip_code}
                          </span>
                          {exceeds || !trip.can_confirm ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-status-err-border bg-status-err-bg px-2 py-0.5 text-[10px] font-medium text-status-err">
                              <AlertOctagon className="size-3" aria-hidden="true" />
                              {trip.total_crates}/{trip.crate_limit}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-status-ok-border bg-status-ok-bg px-2 py-0.5 text-[10px] font-medium text-status-ok">
                              <CheckCircle2 className="size-3" aria-hidden="true" />
                              OK
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-medium text-heading tabular-nums">
                          {formatKg(trip.total_net_kg)} · {trip.total_crates}/
                          {trip.crate_limit} sọt ({formatPct(trip.utilization_pct)})
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted-foreground tabular-nums">
                          <span>{trip.road_distance_km.toLocaleString("vi-VN")} km</span>
                          <span className="font-semibold text-status-ok">
                            -{formatPct(trip.savings_pct)} ({formatVnd(trip.total_trip_cost_vnd)})
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chi tiết chuyến đang chọn */}
              {activeTrip ? (
                <ConsolidationTripDetails
                  trip={activeTrip}
                  isSimulatedData={planResult.is_simulated_data}
                />
              ) : null}

              {/* Các lô chưa thể ghép chuyến */}
              {planResult.unassigned_lots.length > 0 ? (
                <div className="space-y-1.5 rounded-lg border border-status-warn-border bg-status-warn-bg p-3 text-xs text-status-warn">
                  <p className="font-bold">
                    Lô chưa thể ghép chuyến ({planResult.unassigned_lots.length})
                  </p>
                  <ul className="space-y-1">
                    {planResult.unassigned_lots.map((item) => (
                      <li key={item.lot_code}>
                        <span className="font-mono font-bold">{item.lot_code}</span> (
                        {item.farm_name}): {item.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
