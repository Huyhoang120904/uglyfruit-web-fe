"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Database,
  EyeOff,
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
import { useCurrentUser } from "@/app/(auth)/_queries";
import { InlineAlert } from "@/components/inline-alert";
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
import { RIPENESS_LABELS, type Ripeness } from "@/lib/lot-contract";
import type { TripRead } from "@/lib/trip-contract";
import { cn } from "@/lib/utils";
import { formatDateOnly } from "@/lib/vn-time";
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
import {
  ConsolidationTripDetails,
  type PlannedTripContext,
} from "@/app/(consolidation)/consolidation/_components/consolidation-trip-details";
import { GrowerPlannedTripCard } from "@/app/(consolidation)/consolidation/_components/grower-planned-trip-card";

interface FactoryOption {
  id: string;
  name: string;
  province: string;
  geo_lat: number | null;
  geo_lng: number | null;
}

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

function ripenessLabel(ripeness: Ripeness | null): string {
  return ripeness ? RIPENESS_LABELS[ripeness] : "Chưa rõ độ chín";
}

export function ConsolidationWorkbench() {
  const { data: user } = useCurrentUser();
  const userRole = user?.role;
  const isFactoryRole =
    userRole === "factory_buyer" || userRole === "factory_kcs";
  const isGrower = userRole === "grower";

  const statusQuery = useVietMapStatus();
  const candidatesQuery = useConsolidationCandidates({ enabled: !isFactoryRole });
  const planMutation = usePlanConsolidation();

  const [mapStyle, setMapStyle] = useState<VietMapStyle>("tm");
  const [sourceMode, setSourceMode] = useState<SourceMode>("real_db");
  const [pickMode, setPickMode] = useState<MapPickMode>("none");

  const effectiveSourceMode: SourceMode = isGrower
    ? "real_db"
    : isFactoryRole
      ? "sandbox"
      : sourceMode;

  // Ghim nhà máy và ngày nhận khi dữ liệu lần đầu tải xong; không tự nhảy khi refetch
  const [pinnedFactory, setPinnedFactory] = useState<FactoryOption | null>(null);
  const [pinnedDate, setPinnedDate] = useState<string | null>(null);
  const [selectedLotIds, setSelectedLotIds] = useState<string[] | null>(null);
  const [proposedBySlot, setProposedBySlot] = useState<Record<string, TripRead>>(
    {},
  );

  // Dữ liệu chế độ mô phỏng (chỉ dành cho admin & nhà máy)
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

  // Tham số lập kế hoạch
  const [ripenessProfile, setRipenessProfile] =
    useState<RipenessProfile>("soft_ripe");
  const [targetArrivalTime, setTargetArrivalTime] = useState("08:00");
  const [maxStopsPerTrip, setMaxStopsPerTrip] = useState(3);
  const [includeCrateReturnFee, setIncludeCrateReturnFee] = useState(true);

  const [planResult, setPlanResult] =
    useState<PlanConsolidationResponse | null>(null);
  const [plannedContext, setPlannedContext] =
    useState<PlannedTripContext | null>(null);
  const [activeTripCode, setActiveTripCode] = useState<string | null>(null);
  const [lastProposedTrip, setLastProposedTrip] = useState<TripRead | null>(null);

  const candidates = candidatesQuery.data;
  const factories = useMemo(
    () => candidates?.factories ?? [],
    [candidates?.factories],
  );
  const realLots = useMemo(() => candidates?.lots ?? [], [candidates?.lots]);
  const ownPoint = candidates?.own_collection_point ?? null;

  const liveFactories = useMemo<FactoryOption[]>(() => {
    const factoryById = new Map(factories.map((f) => [f.id, f]));
    const seen = new Set<string>();
    const list: FactoryOption[] = [];

    for (const lot of realLots) {
      if (seen.has(lot.factory_id)) continue;
      seen.add(lot.factory_id);
      const match = factoryById.get(lot.factory_id);
      list.push({
        id: lot.factory_id,
        name: match?.name ?? "Nhà máy chế biến",
        province: match?.province ?? "",
        geo_lat: match?.geo_lat ?? null,
        geo_lng: match?.geo_lng ?? null,
      });
    }
    return list;
  }, [factories, realLots]);

  // Ghim cặp nhà máy + ngày đầu tiên đúng một lần khi có lô khả dụng lần đầu
  if (candidates && pinnedFactory === null && liveFactories.length > 0) {
    const firstFactory = liveFactories[0];
    if (firstFactory) {
      const firstDate =
        realLots
          .filter((l) => l.factory_id === firstFactory.id)
          .map((l) => l.receiving_date)
          .sort()[0] ?? null;
      setPinnedFactory(firstFactory);
      setPinnedDate(firstDate);
    }
  }

  const dropdownFactories = useMemo(() => {
    if (
      !pinnedFactory ||
      liveFactories.some((f) => f.id === pinnedFactory.id)
    ) {
      return liveFactories;
    }
    return [pinnedFactory, ...liveFactories];
  }, [liveFactories, pinnedFactory]);

  const effectiveFactoryId =
    pinnedFactory?.id ?? dropdownFactories[0]?.id ?? "";

  const dropdownDates = useMemo(() => {
    if (!effectiveFactoryId) return [];
    const dates = new Set(
      realLots
        .filter((l) => l.factory_id === effectiveFactoryId)
        .map((l) => l.receiving_date),
    );
    if (pinnedDate) {
      dates.add(pinnedDate);
    }
    return [...dates].sort();
  }, [realLots, effectiveFactoryId, pinnedDate]);

  const effectiveReceivingDate = pinnedDate ?? dropdownDates[0] ?? "";

  const filteredRealLots = useMemo(() => {
    if (!effectiveFactoryId || !effectiveReceivingDate) return [];
    return realLots.filter(
      (l) =>
        l.factory_id === effectiveFactoryId &&
        l.receiving_date === effectiveReceivingDate,
    );
  }, [realLots, effectiveFactoryId, effectiveReceivingDate]);

  const effectiveLotIds = useMemo(() => {
    if (selectedLotIds === null) return filteredRealLots.map((l) => l.id);
    const validSet = new Set(filteredRealLots.map((l) => l.id));
    return selectedLotIds.filter((id) => validSet.has(id));
  }, [selectedLotIds, filteredRealLots]);

  const selectedWindowLabels = useMemo(() => {
    const chosen = filteredRealLots.filter((l) => effectiveLotIds.includes(l.id));
    const labels = new Set<string>();
    for (const lot of chosen) {
      if (lot.window_start && lot.window_end) {
        labels.add(`${lot.window_start.slice(0, 5)}–${lot.window_end.slice(0, 5)}`);
      }
    }
    return [...labels];
  }, [filteredRealLots, effectiveLotIds]);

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
    () => dropdownFactories.find((f) => f.id === effectiveFactoryId) ?? null,
    [dropdownFactories, effectiveFactoryId],
  );

  // Điểm hiển thị trên bản đồ trước khi có kết quả chuyến (chỉ vẽ điểm có toạ độ hợp lệ)
  const pendingMarkers = useMemo<CanvasMarkerPoint[]>(() => {
    const markers: CanvasMarkerPoint[] = [];

    if (effectiveSourceMode === "real_db") {
      if (
        ownPoint &&
        typeof ownPoint.geo_lat === "number" &&
        Number.isFinite(ownPoint.geo_lat) &&
        typeof ownPoint.geo_lng === "number" &&
        Number.isFinite(ownPoint.geo_lng)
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

      for (const lot of filteredRealLots) {
        if (
          effectiveLotIds.includes(lot.id) &&
          typeof lot.geo_lat === "number" &&
          Number.isFinite(lot.geo_lat) &&
          typeof lot.geo_lng === "number" &&
          Number.isFinite(lot.geo_lng)
        ) {
          markers.push({
            id: `lot-${lot.id}`,
            label: lot.farm_name,
            sublabel: `${lot.lot_code} · ${lot.declared_weight_kg.toLocaleString("vi-VN")} kg`,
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
        Number.isFinite(selectedRealFactory.geo_lat) &&
        typeof selectedRealFactory.geo_lng === "number" &&
        Number.isFinite(selectedRealFactory.geo_lng)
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
  }, [
    effectiveSourceMode,
    ownPoint,
    filteredRealLots,
    effectiveLotIds,
    selectedRealFactory,
    sandboxLots,
  ]);

  const mapDestination = useMemo<ConsolidationDestination | null>(() => {
    if (planResult) return planResult.destination;
    if (effectiveSourceMode === "sandbox") return sandboxDestination;
    if (
      selectedRealFactory &&
      typeof selectedRealFactory.geo_lat === "number" &&
      Number.isFinite(selectedRealFactory.geo_lat) &&
      typeof selectedRealFactory.geo_lng === "number" &&
      Number.isFinite(selectedRealFactory.geo_lng)
    ) {
      return {
        name: selectedRealFactory.name,
        province: selectedRealFactory.province,
        geo_lat: selectedRealFactory.geo_lat,
        geo_lng: selectedRealFactory.geo_lng,
      };
    }
    return null;
  }, [planResult, effectiveSourceMode, sandboxDestination, selectedRealFactory]);

  const hiddenStopsNotice = useMemo<string | null>(() => {
    if (effectiveSourceMode !== "real_db") return null;
    if (planResult) {
      const hasHidden =
        Boolean(activeTrip?.has_hidden_stops) ||
        planResult.trips.some((t) => t.has_hidden_stops);
      if (hasHidden) {
        return "Chuyến có điểm lấy của nhà vườn khác: bản đồ chỉ hiển thị điểm lấy của bạn và nhà máy đích; toạ độ điểm lấy khác và tuyến đường chi tiết được ẩn.";
      }
      return null;
    }
    if (
      isGrower &&
      filteredRealLots.some(
        (lot) =>
          effectiveLotIds.includes(lot.id) &&
          !lot.is_own &&
          (lot.geo_lat === null || lot.geo_lng === null),
      )
    ) {
      return "Bản đồ chỉ hiển thị điểm gom của bạn và nhà máy đích. Vị trí các lô của nhà vườn khác được ẩn.";
    }
    return null;
  }, [
    effectiveSourceMode,
    planResult,
    activeTrip,
    isGrower,
    filteredRealLots,
    effectiveLotIds,
  ]);

  const showOsrmDisclosure =
    (statusQuery.data && !statusQuery.data.services_key_configured) ||
    planResult?.routing_provider === "osrm_fallback" ||
    Boolean(planResult?.vietmap_routing_warning);

  function clearPlan() {
    setPlanResult(null);
    setPlannedContext(null);
    setActiveTripCode(null);
  }

  function handleSwitchMode(next: SourceMode) {
    if (isGrower && next === "sandbox") return;
    if (isFactoryRole && next === "real_db") return;
    setSourceMode(next);
    setPickMode("none");
    setLastProposedTrip(null);
    clearPlan();
  }

  function handleLoadDongNaiPreset() {
    if (isGrower) return;
    setSourceMode("sandbox");
    setPickMode("none");
    setSandboxDestination({ ...SANDBOX_DONG_NAI_PRESET.destination });
    setSandboxLots(SANDBOX_DONG_NAI_PRESET.lots.map((l) => ({ ...l })));
    setRipenessProfile("soft_ripe");
    setTargetArrivalTime("08:00");
    setMaxStopsPerTrip(3);
    setIncludeCrateReturnFee(true);
    setLastProposedTrip(null);
    clearPlan();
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
    if (effectiveSourceMode !== "sandbox") return;

    if (pickMode === "destination") {
      setSandboxDestination((prev) => ({
        ...prev,
        geo_lat: coords.lat,
        geo_lng: coords.lng,
      }));
      clearPlan();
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
      clearPlan();
      setPickMode("none");
      toast.success(`Đã thêm ${code} tại (${coords.lat}, ${coords.lng})`);
    }
  }

  function handleAddSandboxLot() {
    const kg = Number.parseFloat(newLotKg);
    const crates = Number.parseInt(newLotCrates, 10);
    const lat = Number.parseFloat(newLotLat);
    const lng = Number.parseFloat(newLotLng);

    if (
      !newLotFarm.trim() ||
      !Number.isFinite(kg) ||
      kg <= 0 ||
      !Number.isFinite(crates) ||
      crates <= 0
    ) {
      toast.error("Vui lòng nhập tên vựa, số kg và số sọt hợp lệ.");
      return;
    }
    if (
      !Number.isFinite(lat) ||
      lat < -90 ||
      lat > 90 ||
      !Number.isFinite(lng) ||
      lng < -180 ||
      lng > 180
    ) {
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
    clearPlan();
  }

  function handleRemoveSandboxLot(lotCode: string) {
    setSandboxLots((prev) => prev.filter((item) => item.lot_code !== lotCode));
    clearPlan();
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
    clearPlan();
  }

  function handleToggleRealLot(lotId: string) {
    setSelectedLotIds((prev) => {
      const base = prev === null ? filteredRealLots.map((l) => l.id) : prev;
      return base.includes(lotId)
        ? base.filter((id) => id !== lotId)
        : [...base, lotId];
    });
    clearPlan();
  }

  const hasValidArrivalTime = /^\d{2}:\d{2}$/.test(targetArrivalTime);

  async function handleRunPlan() {
    try {
      setLastProposedTrip(null);

      if (!hasValidArrivalTime) {
        toast.error("Vui lòng nhập giờ đến xưởng hợp lệ.");
        return;
      }

      if (effectiveSourceMode === "real_db") {
        if (
          !effectiveFactoryId ||
          !effectiveReceivingDate ||
          effectiveLotIds.length === 0
        ) {
          toast.error("Chưa đủ dữ liệu để gom chuyến", {
            description:
              "Cần chọn nhà máy, ngày nhận và ít nhất 1 lô hàng đủ điều kiện.",
          });
          return;
        }

        const snapshot: PlannedTripContext = {
          sourceMode: "real_db",
          factoryId: effectiveFactoryId,
          factoryName: selectedRealFactory?.name ?? "Nhà máy chế biến",
          receivingDate: effectiveReceivingDate,
          targetArrivalTime,
        };

        const result = await planMutation.mutateAsync({
          source_mode: "real_db",
          factory_id: effectiveFactoryId,
          receiving_date: effectiveReceivingDate,
          lot_ids: effectiveLotIds,
          ripeness_profile: "soft_ripe",
          target_arrival_time: targetArrivalTime,
          vehicle_payload_kg: 2000,
          max_stops_per_trip: 3,
          include_empty_crate_return_fee: true,
        });
        setPlanResult(result);
        setPlannedContext(snapshot);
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

      const snapshot: PlannedTripContext = {
        sourceMode: "sandbox",
        factoryId: null,
        factoryName: sandboxDestination.name,
        receivingDate: null,
        targetArrivalTime,
      };

      const result = await planMutation.mutateAsync({
        source_mode: "sandbox",
        receiving_date: null,
        destination: sandboxDestination,
        sandbox_lots: sandboxLots,
        ripeness_profile: ripenessProfile,
        target_arrival_time: targetArrivalTime,
        vehicle_payload_kg: 2000,
        max_stops_per_trip: maxStopsPerTrip,
        include_empty_crate_return_fee: includeCrateReturnFee,
      });
      setPlanResult(result);
      setPlannedContext(snapshot);
      setActiveTripCode(result.trips[0]?.trip_code ?? null);
    } catch {
      // Lỗi đã được hiển thị qua toast trong usePlanConsolidation().onError
    }
  }

  function handleTripProposed(created: TripRead) {
    const slotKey = `${created.factory.id}::${created.receiving_date}`;
    setProposedBySlot((prev) => ({ ...prev, [slotKey]: created }));
    setPinnedFactory((prev) =>
      prev?.id === created.factory.id
        ? prev
        : {
            id: created.factory.id,
            name: created.factory.name,
            province: created.factory.province,
            geo_lat: selectedRealFactory?.geo_lat ?? null,
            geo_lng: selectedRealFactory?.geo_lng ?? null,
          },
    );
    setPinnedDate(created.receiving_date);
    setLastProposedTrip(created);
    setSelectedLotIds(null);
    clearPlan();
  }

  const hasPinnedSlot = Boolean(pinnedFactory && effectiveReceivingDate);
  const showPinnedEmptySlot = hasPinnedSlot && filteredRealLots.length === 0;
  const currentSlotKey = `${effectiveFactoryId}::${effectiveReceivingDate}`;
  const slotProposedTrip = proposedBySlot[currentSlotKey];

  const canSubmit =
    !planMutation.isPending &&
    hasValidArrivalTime &&
    (effectiveSourceMode === "sandbox"
      ? sandboxLots.length > 0
      : Boolean(effectiveFactoryId) &&
        Boolean(effectiveReceivingDate) &&
        effectiveLotIds.length > 0);

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:overflow-hidden">
      {/* Thanh trạng thái VietMap: chỉ hiển thị cho quản trị viên và chế độ mô phỏng */}
      {!isGrower ? (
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
                {effectiveSourceMode === "real_db"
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
      ) : null}

      {/* Bố cục Split Pane 2D CSS Grid */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(440px,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        {/* Cột trái: Bản đồ VietMap */}
        <section
          aria-label="Không gian bản đồ VietMap"
          className="min-h-[380px] min-w-0 lg:h-full lg:min-h-0"
        >
          <VietMapCanvas
            styleId={mapStyle}
            onStyleChange={setMapStyle}
            pickMode={effectiveSourceMode === "sandbox" ? pickMode : "none"}
            onMapPick={handleMapPick}
            trips={planResult?.trips ?? []}
            activeTripCode={effectiveActiveTripCode}
            onSelectTrip={(code) => setActiveTripCode(code)}
            destination={mapDestination}
            pendingMarkers={pendingMarkers}
            hiddenStopsNotice={hiddenStopsNotice}
          />
        </section>

        {/* Cột phải: Bảng điều khiển & Kết quả gom chuyến */}
        <aside
          aria-label="Bảng cấu hình và kết quả tự gom chuyến"
          className="min-h-0 min-w-0 space-y-4 overflow-y-auto overscroll-contain border-t border-border bg-background p-3 [scrollbar-gutter:stable] sm:p-4 lg:border-l lg:border-t-0"
        >
          {isFactoryRole ? (
            <InlineAlert
              tone="info"
              title="Chế độ mô phỏng cho tài khoản nhà máy"
              action={
                userRole === "factory_buyer" ? (
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="h-8 shrink-0 text-xs"
                  >
                    <Link href="/factory/inbound">Xem lịch xe về cổng</Link>
                  </Button>
                ) : undefined
              }
            >
              Tài khoản nhà máy chỉ sử dụng bản đồ mô phỏng để tham khảo. Các
              chuyến đã được nhà vườn xác nhận hiển thị tại mục Lịch xe về
              cổng.
            </InlineAlert>
          ) : !isGrower ? (
            <div className="grid grid-cols-2 gap-0.5 rounded-lg border border-border bg-surface-subtle p-0.5">
              <button
                type="button"
                onClick={() => handleSwitchMode("real_db")}
                aria-pressed={effectiveSourceMode === "real_db"}
                className={cn(
                  "flex h-8 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                  effectiveSourceMode === "real_db"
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
                aria-pressed={effectiveSourceMode === "sandbox"}
                className={cn(
                  "flex h-8 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                  effectiveSourceMode === "sandbox"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-heading",
                )}
              >
                <FlaskConical className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Mô phỏng gom chuyến</span>
              </button>
            </div>
          ) : null}

          {lastProposedTrip && !showPinnedEmptySlot ? (
            <InlineAlert
              tone="ok"
              title={
                lastProposedTrip.status === "confirmed"
                  ? `Đã xác nhận chuyến ${lastProposedTrip.trip_code}`
                  : `Đã đề xuất chuyến ${lastProposedTrip.trip_code}`
              }
              action={
                isGrower ? (
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="h-8 shrink-0 text-xs"
                  >
                    <Link href="/grower/trips">Xem chuyến</Link>
                  </Button>
                ) : undefined
              }
            >
              {lastProposedTrip.status === "confirmed"
                ? "Chuyến đã được xác nhận và hiển thị trong Lịch ghép chuyến."
                : "Đang chờ các nhà vườn khác trên chuyến cùng xác nhận."}
            </InlineAlert>
          ) : null}

          {/* Nội dung theo từng chế độ */}
          {effectiveSourceMode === "real_db" ? (
            <section className="space-y-3 rounded-xl border border-border bg-card p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-sm font-semibold text-heading">
                  Chọn nhà máy, ngày nhận &amp; lô đã chốt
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
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              ) : candidatesQuery.isError ? (
                <div className="space-y-2 rounded-xl border border-status-err-border bg-status-err-bg p-3 text-xs text-status-err">
                  <p className="font-semibold">Không tải được dữ liệu gom chuyến</p>
                  <p>
                    {candidatesQuery.error instanceof Error
                      ? candidatesQuery.error.message
                      : "Kiểm tra kết nối API."}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void candidatesQuery.refetch()}
                    className="h-8 bg-card text-xs text-heading"
                  >
                    Thử lại
                  </Button>
                </div>
              ) : !hasPinnedSlot &&
                (dropdownFactories.length === 0 || realLots.length === 0) ? (
                <div className="space-y-2.5 rounded-xl border border-border-subtle bg-surface-subtle p-3.5 text-xs">
                  <p className="font-semibold text-heading">
                    Chưa có lô đủ điều kiện gom chuyến
                  </p>
                  <p className="text-muted-foreground">
                    Hệ thống chỉ gom các lô đã được xưởng chốt (ngày nhận từ
                    hôm nay trở đi theo giờ Việt Nam) và chưa thuộc chuyến đang
                    hoạt động.
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
                    {ownPoint ? (
                      <li className="text-status-ok">
                        Điểm gom của bạn (<strong className="font-mono">{ownPoint.point_code}</strong>{" "}
                        · {ownPoint.province}) đã được ghim trên bản đồ.
                      </li>
                    ) : (
                      <li>Tài khoản chưa có điểm gom có toạ độ GPS.</li>
                    )}
                  </ul>
                  {isGrower ? (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="h-8.5 w-full rounded-md text-xs font-medium"
                    >
                      <Link href="/grower/offers">Xem chào giá nguyên lô</Link>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleLoadDongNaiPreset}
                      className="h-8.5 w-full gap-1.5 rounded-md text-xs font-medium"
                    >
                      <FlaskConical className="size-3.5" aria-hidden="true" />
                      Chuyển sang Mô phỏng (6 vựa Đồng Nai)
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                    <div className="min-w-0 space-y-1">
                      <Label htmlFor="real-factory-select" className="text-xs font-bold">
                        Nhà máy đích
                      </Label>
                      <Select
                        value={effectiveFactoryId}
                        onValueChange={(value) => {
                          const nextFactory =
                            dropdownFactories.find((f) => f.id === value) ?? null;
                          const nextDates = realLots
                            .filter((l) => l.factory_id === value)
                            .map((l) => l.receiving_date)
                            .sort();
                          setPinnedFactory(nextFactory);
                          setPinnedDate(nextDates[0] ?? null);
                          setSelectedLotIds(null);
                          setLastProposedTrip(null);
                          clearPlan();
                        }}
                      >
                        <SelectTrigger
                          id="real-factory-select"
                          title={selectedRealFactory?.name}
                          className="h-9 w-full min-w-0 overflow-hidden text-xs *:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:flex-1 *:data-[slot=select-value]:truncate *:data-[slot=select-value]:text-left"
                        >
                          <SelectValue placeholder="Chọn nhà máy" />
                        </SelectTrigger>
                        <SelectContent className="max-w-[calc(100vw-2rem)]">
                          {dropdownFactories.map((factory) => (
                            <SelectItem key={factory.id} value={factory.id}>
                              {factory.name}
                              {factory.province ? ` (${factory.province})` : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="min-w-0 space-y-1">
                      <Label htmlFor="real-date-select" className="text-xs font-bold">
                        Ngày nhận tại xưởng
                      </Label>
                      <Select
                        value={effectiveReceivingDate}
                        onValueChange={(value) => {
                          setPinnedDate(value);
                          setSelectedLotIds(null);
                          setLastProposedTrip(null);
                          clearPlan();
                        }}
                      >
                        <SelectTrigger
                          id="real-date-select"
                          className="h-9 w-full min-w-0 overflow-hidden text-xs *:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:flex-1 *:data-[slot=select-value]:truncate *:data-[slot=select-value]:text-left"
                        >
                          <SelectValue placeholder="Chọn ngày nhận" />
                        </SelectTrigger>
                        <SelectContent className="max-w-[calc(100vw-2rem)]">
                          {dropdownDates.map((date) => (
                            <SelectItem key={date} value={date}>
                              {formatDateOnly(date)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {showPinnedEmptySlot ? (
                    <InlineAlert
                      tone={slotProposedTrip ? "ok" : "info"}
                      title={
                        slotProposedTrip
                          ? slotProposedTrip.status === "confirmed"
                            ? `Các lô ngày ${formatDateOnly(effectiveReceivingDate)} đã có chuyến, đã được xác nhận`
                            : `Các lô ngày ${formatDateOnly(effectiveReceivingDate)} đã có chuyến, đang chờ xác nhận`
                          : `Không còn lô nào chờ gom cho ngày ${formatDateOnly(effectiveReceivingDate)}. Lô có thể đã nằm trên một chuyến.`
                      }
                      action={
                        isGrower ? (
                          <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="h-8 shrink-0 text-xs"
                          >
                            <Link href="/grower/trips">Xem chuyến</Link>
                          </Button>
                        ) : undefined
                      }
                    />
                  ) : (
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-heading">
                        Chọn lô tham gia gom ({effectiveLotIds.length}/{filteredRealLots.length})
                      </p>
                      <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                        {filteredRealLots.map((lot) => {
                          const checked = effectiveLotIds.includes(lot.id);
                          const hideLocation = isGrower && !lot.is_own;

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
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                                    <span className="font-bold text-heading">
                                      {lot.farm_name}
                                    </span>
                                    {isGrower ? (
                                      lot.is_own ? (
                                        <span className="rounded border border-status-ok-border bg-status-ok-bg px-1.5 py-0.5 text-[10px] font-medium text-status-ok">
                                          Của bạn
                                        </span>
                                      ) : (
                                        <span className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                          Nhà vườn khác
                                        </span>
                                      )
                                    ) : null}
                                  </div>
                                  <span className="font-mono text-[10px] font-semibold text-accent-ink">
                                    {lot.lot_code}
                                  </span>
                                </div>
                                <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                                  {lot.declared_weight_kg.toLocaleString("vi-VN")} kg ·{" "}
                                  {lot.crates_total ?? "?"} sọt ·{" "}
                                  {ripenessLabel(lot.ripeness)}
                                  {lot.window_start && lot.window_end
                                    ? ` · Khung ${lot.window_start.slice(0, 5)}–${lot.window_end.slice(0, 5)}`
                                    : ""}
                                </p>
                                {hideLocation ? (
                                  <p className="flex flex-wrap items-center gap-1 text-[10.5px] text-muted-foreground">
                                    <span>{lot.province} ·</span>
                                    <span className="inline-flex items-center gap-1">
                                      <EyeOff className="size-3" aria-hidden="true" />
                                      Vị trí điểm lấy được ẩn
                                    </span>
                                  </p>
                                ) : (
                                  <p className="text-[10.5px] text-muted-foreground">
                                    {lot.province}
                                    {lot.feeder_transfer_required ? " · Tăng bo hẻm nhỏ" : ""}
                                  </p>
                                )}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          ) : (
            <section className="space-y-3 rounded-xl border border-border bg-card p-3.5">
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
                        clearPlan();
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
                      clearPlan();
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
                        clearPlan();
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
                        clearPlan();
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
                    <Label htmlFor="sandbox-lot-farm" className="text-[11px]">
                      Tên vựa
                    </Label>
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

          {/* Tham số thời gian & nút chạy (ẩn khi ngày đang ghim không còn lô nào) */}
          {effectiveSourceMode === "sandbox" || filteredRealLots.length > 0 ? (
            <section className="space-y-3 rounded-xl border border-border bg-card p-3.5">
              <h2 className="font-heading text-sm font-semibold text-heading">
                {effectiveSourceMode === "real_db"
                  ? "Giờ đến xưởng"
                  : "Ràng buộc & tham số gom chuyến 2T"}
              </h2>

              {effectiveSourceMode === "real_db" ? (
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <Label htmlFor="target-arrival" className="text-xs font-medium">
                      Giờ đến xưởng mục tiêu (giờ Việt Nam)
                    </Label>
                    <Input
                      id="target-arrival"
                      type="time"
                      value={targetArrivalTime}
                      aria-invalid={!hasValidArrivalTime || undefined}
                      onChange={(e) => {
                        setTargetArrivalTime(e.target.value);
                        clearPlan();
                      }}
                      className="h-9 text-xs tabular-nums"
                    />
                    {!hasValidArrivalTime ? (
                      <p role="alert" className="text-[11px] text-status-err">
                        Vui lòng nhập giờ đến xưởng.
                      </p>
                    ) : null}
                    {selectedWindowLabels.length > 0 ? (
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        Khung giờ nhận của các lô đã chọn:{" "}
                        <span className="font-medium text-heading">
                          {selectedWindowLabels.join(", ")}
                        </span>
                      </p>
                    ) : null}
                  </div>

                  {!isGrower ? (
                    <ul className="space-y-1 rounded-md border border-border-subtle bg-surface-subtle px-3 py-2 text-[11px] text-muted-foreground">
                      <li>Tải trọng tối đa: 2.000 kg (gồm hàng và sọt)</li>
                      <li>Số điểm đón tối đa: 3 điểm / chuyến</li>
                      <li>
                        Trần xếp sọt: 84 sọt nếu có lô chín mềm hoặc chưa rõ độ chín;
                        112 sọt nếu tất cả hườm / cứng
                      </li>
                      <li>Ước tính cước đã bao gồm phí hoàn trả sọt rỗng</li>
                    </ul>
                  ) : null}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor="ripeness-profile" className="text-xs font-medium">
                        Hồ sơ độ chín (trần xếp tầng sọt)
                      </Label>
                      <Select
                        value={ripenessProfile}
                        onValueChange={(value) => {
                          setRipenessProfile(value as RipenessProfile);
                          clearPlan();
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
                            Hườm / Cứng (tối đa 112 sọt / 4 tầng)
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
                        aria-invalid={!hasValidArrivalTime || undefined}
                        onChange={(e) => {
                          setTargetArrivalTime(e.target.value);
                          clearPlan();
                        }}
                        className="h-9 text-xs tabular-nums"
                      />
                      {!hasValidArrivalTime ? (
                        <p role="alert" className="text-[11px] text-status-err">
                          Vui lòng nhập giờ đến xưởng.
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="max-stops" className="text-xs font-medium">
                        Số điểm đón tối đa / xe
                      </Label>
                      <Select
                        value={String(maxStopsPerTrip)}
                        onValueChange={(val) => {
                          setMaxStopsPerTrip(Number.parseInt(val, 10));
                          clearPlan();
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
                        clearPlan();
                      }}
                      className="size-4 accent-primary"
                    />
                    <span>Bao gồm phí hoàn trả sọt rỗng (100.000 đ / vựa)</span>
                  </label>
                </>
              )}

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
          ) : null}

          {/* Kết quả gom chuyến */}
          {planResult ? (
            isGrower ? (
              <section aria-label="Kết quả gom chuyến" className="space-y-3">
                {planResult.trips.length > 0 ? (
                  <>
                    {planResult.trips.length > 1 ? (
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground">
                          Chọn chuyến để xem và đề xuất ({planResult.trips.length})
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {planResult.trips.map((trip) => {
                            const selected =
                              trip.trip_code === effectiveActiveTripCode;
                            const exceeds =
                              trip.stacking_status === "exceeds_soft_ripe_limit";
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
                                  <span className="font-heading text-xs font-semibold text-heading">
                                    Ngày{" "}
                                    {formatDateOnly(
                                      plannedContext?.receivingDate ??
                                        effectiveReceivingDate,
                                    )}
                                  </span>
                                  {exceeds || !trip.can_confirm ? (
                                    <span className="inline-flex items-center gap-0.5 rounded-full border border-status-err-border bg-status-err-bg px-2 py-0.5 text-[10px] font-medium text-status-err">
                                      <AlertOctagon className="size-3" aria-hidden="true" />
                                      Cần kiểm tra
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-0.5 rounded-full border border-status-ok-border bg-status-ok-bg px-2 py-0.5 text-[10px] font-medium text-status-ok">
                                      <CheckCircle2 className="size-3" aria-hidden="true" />
                                      Hợp lệ
                                    </span>
                                  )}
                                </div>
                                <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
                                  {trip.trip_code} · {formatKg(trip.total_net_kg)} ·{" "}
                                  {trip.total_crates} sọt
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}

                    {activeTrip &&
                    plannedContext?.factoryId &&
                    plannedContext?.receivingDate ? (
                      <GrowerPlannedTripCard
                        trip={activeTrip}
                        factoryId={plannedContext.factoryId}
                        factoryName={plannedContext.factoryName ?? "Nhà máy đích"}
                        receivingDate={plannedContext.receivingDate}
                        targetArrivalTime={plannedContext.targetArrivalTime}
                        onTripProposed={handleTripProposed}
                        onPlanOutdated={clearPlan}
                      />
                    ) : null}
                  </>
                ) : (
                  <InlineAlert tone="warn" title="Không lập được chuyến nào">
                    Không có lô nào hợp lệ để ghép thành chuyến với giờ đến mục
                    tiêu đã chọn. Kiểm tra lý do ở danh sách lô chưa ghép bên dưới.
                  </InlineAlert>
                )}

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
            ) : (
              <section aria-label="Kết quả gom chuyến" className="space-y-3">
                {/* Disclaimer BOT & dữ liệu mô phỏng (admin & sandbox) */}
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

                {planResult.trips.length > 0 ? (
                  <>
                    {/* KPI Strip */}
                    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border-subtle">
                      <div className="bg-card p-3">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          Chuyến dự kiến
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
                          {planResult.is_simulated_data
                            ? "Km đường bộ tiết kiệm"
                            : "Quãng đường dự kiến"}
                        </p>
                        {planResult.is_simulated_data ? (
                          <>
                            <p className="mt-0.5 font-heading text-[17px] font-semibold text-accent-ink tabular-nums">
                              -{planResult.summary.distance_saved_km.toLocaleString("vi-VN")}{" "}
                              <span className="text-xs font-medium">km</span>
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                              {planResult.summary.consolidated_total_distance_km.toLocaleString("vi-VN")}{" "}
                              vs {planResult.summary.solo_total_distance_km.toLocaleString("vi-VN")} km
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="mt-0.5 font-heading text-[17px] font-semibold text-heading tabular-nums">
                              {planResult.summary.consolidated_total_distance_km.toLocaleString("vi-VN")}{" "}
                              <span className="text-xs font-medium">km</span>
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                              Tổng đi lẻ:{" "}
                              {planResult.summary.solo_total_distance_km.toLocaleString("vi-VN")} km
                            </p>
                          </>
                        )}
                      </div>

                      <div className="bg-card p-3">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          {planResult.is_simulated_data
                            ? "Tổng cước ước tính & chênh lệch"
                            : "Tổng cước ước tính"}
                        </p>
                        {planResult.is_simulated_data ? (
                          <>
                            <p className="mt-0.5 font-heading text-[17px] font-semibold text-status-ok tabular-nums">
                              -{formatPct(planResult.summary.total_savings_pct)}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                              {formatVnd(planResult.summary.consolidated_total_cost_vnd)} (giảm{" "}
                              {formatVnd(planResult.summary.total_savings_vnd)})
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="mt-0.5 font-heading text-[17px] font-semibold text-heading tabular-nums">
                              {formatVnd(planResult.summary.consolidated_total_cost_vnd)}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                              Đi riêng ước tính:{" "}
                              {formatVnd(planResult.summary.solo_total_cost_vnd)}
                            </p>
                          </>
                        )}
                      </div>

                      <div className="bg-card p-3">
                        <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                          <Leaf className="size-3 text-status-ok" aria-hidden="true" />
                          CO₂e ước tính
                        </p>
                        {planResult.is_simulated_data ? (
                          <>
                            <p className="mt-0.5 font-heading text-[17px] font-semibold text-status-ok tabular-nums">
                              -{formatPct(planResult.summary.co2_saved_pct)}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                              {planResult.summary.estimated_co2_consolidated_kg.toLocaleString("vi-VN")}{" "}
                              vs {planResult.summary.estimated_co2_solo_kg.toLocaleString("vi-VN")} kg
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="mt-0.5 font-heading text-[17px] font-semibold text-heading tabular-nums">
                              {planResult.summary.estimated_co2_consolidated_kg.toLocaleString("vi-VN")}{" "}
                              <span className="text-xs font-medium">kg</span>
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                              Đi riêng:{" "}
                              {planResult.summary.estimated_co2_solo_kg.toLocaleString("vi-VN")} kg
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Thẻ từng chuyến (click để highlight trên bản đồ) */}
                    {planResult.trips.length > 1 || planResult.is_simulated_data ? (
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground">
                          Danh sách chuyến xe (chọn để xem chi tiết)
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {planResult.trips.map((trip) => {
                            const selected =
                              trip.trip_code === effectiveActiveTripCode;
                            const exceeds =
                              trip.stacking_status === "exceeds_soft_ripe_limit";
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
                                      Hợp lệ
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] font-medium text-heading tabular-nums">
                                  {formatKg(trip.total_net_kg)} · {trip.total_crates}/
                                  {trip.crate_limit} sọt ({formatPct(trip.utilization_pct)})
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted-foreground tabular-nums">
                                  <span>
                                    {trip.road_distance_km.toLocaleString("vi-VN")} km
                                  </span>
                                  <span className="font-semibold text-heading">
                                    {planResult.is_simulated_data
                                      ? `-${formatPct(trip.savings_pct)} (${formatVnd(trip.total_trip_cost_vnd)})`
                                      : `Ước tính ${formatVnd(trip.total_trip_cost_vnd)}`}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}

                    {/* Chi tiết chuyến đang chọn */}
                    {activeTrip ? (
                      <ConsolidationTripDetails
                        trip={activeTrip}
                        isSimulatedData={planResult.is_simulated_data}
                        userRole={userRole}
                        plannedContext={plannedContext}
                        onTripProposed={handleTripProposed}
                        onPlanOutdated={clearPlan}
                      />
                    ) : null}
                  </>
                ) : (
                  <InlineAlert tone="warn" title="Không lập được chuyến nào">
                    Không có lô nào hợp lệ để ghép thành chuyến với giờ đến mục tiêu
                    đã chọn. Kiểm tra lý do ở danh sách lô chưa ghép bên dưới.
                  </InlineAlert>
                )}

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
            )
          ) : null}
        </aside>
      </div>
    </div>
  );
}
