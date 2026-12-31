export type Cultivar = "Xoài Keo" | "Xoài Đài Loan";
export type RipenessTier = "Chín mềm" | "Hườm / Cứng";

export type DemandStatus = "matching" | "waiting_htx" | "matched" | "closed";
export type MatchVerdict = "MATCH" | "REVIEW" | "BLOCKED";
export type OfferStatus = "pending" | "accepted" | "declined" | "expired";

export interface MockDemand {
  id: string;
  code: string;
  productLine: string;
  cultivar: Cultivar;
  factoryName: string;
  commune: string;
  district: string;
  province: string;
  targetKg: number;
  committedKg: number;
  minBrix: number;
  maxDefectPct: number;
  ripeness: RipenessTier;
  windowLabel: string;
  ttlLabel: string | null;
  status: DemandStatus;
  matchedLotCode: string | null;
  pipelineStep: number; // 1..6
  pipelineTotal: number;
  maxHarvestToReceivingHours: number | null;
  crateExchangeAvailable: boolean | null;
}

export interface MockMatchCandidate {
  id: string;
  demandCode: string;
  lotCode: string;
  coopName: string;
  commune: string;
  district: string;
  province: string;
  cultivar: Cultivar;
  ripeness: RipenessTier;
  weightKg: number;
  crates: number;
  brix: number;
  defectPct: number;
  sampleN: number;
  sampleTarget: number;
  score: number;
  verdict: MatchVerdict;
  acidLocked: boolean;
  dataVersion: number;
  feederFeeVnd: number;
  exceedsGapKg: number;
  reason: string;
  pricePerKgVnd: number;
  estimatedFreightSharedVnd: number;
  estimatedFreightSoloVnd: number;
  maxHarvestToReceivingHours: number | null;
  crateExchangeAvailable: boolean | null;
}

export interface MockGrowerOffer {
  id: string;
  demandCode: string;
  lotCode: string;
  factoryName: string;
  productLine: string;
  cultivar: Cultivar;
  weightKg: number;
  crates: number;
  score: number;
  grossValueVnd: number;
  sharedFreightVnd: number;
  soloFreightVnd: number;
  feederFeeVnd: number;
  freightSavingVnd: number;
  ttlLabel: string;
  status: OfferStatus;
  receivingDate: string;
  maxHarvestToReceivingHours: number | null;
  crateExchangeAvailable: boolean | null;
}

export interface MockHarvestSchedule {
  id: string;
  coopName: string;
  commune: string;
  district: string;
  province: string;
  cultivar: Cultivar;
  expectedDate: string;
  estimatedKg: number;
  estimatedCrates: number;
  ripeness: RipenessTier;
  status: "ready" | "scheduled" | "draft";
  note: string;
}

export interface MockRefPrice {
  id: string;
  cultivar: Cultivar;
  grade: string;
  region: string;
  minVndPerKg: number;
  maxVndPerKg: number;
  updatedAt: string;
  source: string;
}

export interface MockProcessorSpec {
  id: string;
  productLine: string;
  cultivar: Cultivar;
  minBrix: number;
  maxDefectPct: number;
  ripeness: RipenessTier;
  crateWeightKg: number;
  maxHarvestToReceivingHours: number | null;
  crateExchangeAvailable: boolean | null;
  active: boolean;
  updatedAt: string;
}

export interface MockInboundTruck {
  id: string;
  tripCode: string;
  plateNumber: string;
  carrierName: string;
  eta: string;
  dock: string;
  lotCodes: string[];
  cratesLoaded: number;
  crateLimit: number;
  totalKg: number;
  status: "approaching" | "at_gate" | "unloading" | "blocked";
  note: string;
}

export interface MockFactorySettlement {
  id: string;
  period: string;
  lotCode: string;
  tripCode: string;
  coopName: string;
  cultivar: Cultivar;
  declaredKg: number;
  netAcceptedKg: number;
  rejectedPct: number;
  fruitTotalVnd: number;
  holdback10PctVnd: number;
  co2eSavedKg: number;
  status: "verified" | "holdback" | "disputed";
}

export interface MockGrowerTrip {
  id: string;
  tripCode: string;
  routeLabel: string;
  departureDate: string;
  pickupOrder: number;
  vehicleLabel: string;
  lotCode: string;
  cratesUsed: number;
  crateLimit: number;
  ripeness: RipenessTier;
  sharedFreightVnd: number;
  soloFreightVnd: number;
  savingVnd: number;
  paymentStatus: "paid" | "pending_transfer" | "blocked";
  status: "scheduled" | "in_transit" | "hard_blocked";
  blockReason: string | null;
}

export interface MockCrateEntry {
  id: string;
  date: string;
  tripCode: string;
  counterparty: string;
  issued: number;
  returned: number;
  balance: number;
  status: "ok" | "overdue" | "in_transit";
  note: string;
}

export interface MockGateInspection {
  id: string;
  tripCode: string;
  lotCode: string;
  coopName: string;
  cultivar: Cultivar;
  arrivedAt: string;
  declaredKg: number;
  weighedKg: number;
  remoteBrix: number;
  gateBrix: number;
  remoteDefectPct: number;
  gateDefectPct: number;
  cratesReturned: number;
  cratesExpected: number;
  status: "waiting_scale" | "passed" | "flagged";
}

export interface MockKcsHistoryEntry {
  id: string;
  lotCode: string;
  revision: string;
  coopName: string;
  cultivar: Cultivar;
  dataVersion: number;
  action: "signed" | "superseded" | "voided_on_edit";
  actorName: string;
  at: string;
  sha256Short: string;
  reason: string;
}

export interface MockDiscrepancy {
  id: string;
  lotCode: string;
  tripCode: string;
  cultivar: Cultivar;
  metric: "°Brix" | "Tỷ lệ khuyết tật" | "Khối lượng" | "Số sọt";
  aiEstimate: string;
  remoteKcs: string;
  gateMeasured: string;
  deltaLabel: string;
  severity: "ok" | "warn" | "err";
  feedbackSent: boolean;
}

export interface MockDispute {
  id: string;
  code: string;
  lotCode: string;
  tripCode: string;
  coopName: string;
  factoryName: string;
  cultivar: Cultivar;
  holdbackVnd: number;
  status: "open" | "reviewing" | "resolved";
  openedAt: string;
  kcsEvidence: {
    label: string;
    weightKg: number;
    brix: number;
    defectPct: number;
    signedAt: string;
  };
  epodEvidence: {
    label: string;
    weightKg: number;
    crates: number;
    photoCount: number;
    capturedAt: string;
  };
  gateEvidence: {
    label: string;
    weightKg: number;
    brix: number;
    defectPct: number;
    weighedAt: string;
  };
  resolutionNote: string;
}

export interface MockFeeRecord {
  id: string;
  tripCode: string;
  lotCode: string;
  coopName: string;
  soloBaselineVnd: number | null;
  sharedFreightVnd: number;
  savingVnd: number | null;
  feeRatePct: number;
  platformFeeVnd: number | null;
  baselineDocReady: boolean;
  status: "verified" | "awaiting_baseline" | "invoiced";
}

export interface MockComplianceOrg {
  id: string;
  name: string;
  roleLabel: string;
  province: string;
  tt17Ready: boolean;
  flwReportedKg: number;
  rejectedPct30d: number;
  sha256Valid: boolean;
  verified: boolean;
}

export interface MockAuditLog {
  id: string;
  at: string;
  actor: string;
  action: string;
  entity: string;
  hashShort: string;
  status: "ok" | "warn";
}

export interface MockCarrierTrip {
  id: string;
  tripCode: string;
  vehiclePlate: string;
  driverName: string;
  routeLabel: string;
  stops: number;
  cratesLoaded: number;
  crateLimit: number;
  totalFreightVnd: number;
  collectedVnd: number;
  epodDone: boolean;
  status: "dispatched" | "awaiting_transfer" | "completed" | "blocked";
}

export interface MockCarrierVehicle {
  id: string;
  plate: string;
  typeLabel: string;
  maxCratesSoft: number;
  maxCratesFirm: number;
  payloadKg: number;
  cratesOnBoard: number;
  activeTrip: string | null;
  status: "active" | "idle" | "maintenance";
}

export interface MockPublicTrace {
  code: string;
  tripCode: string;
  cultivar: Cultivar;
  gradeLabel: string;
  areaLabel: string; // STRICT Tier 1: commune / district / province ONLY
  weightKg: number;
  crates: number;
  ripeness: RipenessTier;
  harvestDate: string;
  receivedDate: string;
  brix: number;
  defectPct: number;
  sha256Hash: string;
  verifiedAt: string;
  co2eSavedKg: number;
  journey: {
    step: string;
    location: string;
    at: string;
    status: "verified" | "pending";
  }[];
  redactionNotice: string;
}

export interface MockDriverStop {
  order: number;
  lotCode: string;
  coopName: string;
  commune: string;
  district: string;
  province: string;
  crates: number;
  weightKg: number;
  bayTag: string;
  freightShareVnd: number;
  paymentState: "paid" | "awaiting_vietqr";
  hasWeighTicketPhoto: boolean;
  hasTruckBedPhoto: boolean;
  mapsQuery: string;
}

export interface MockDriverTrip {
  token: string;
  tripCode: string;
  vehiclePlate: string;
  factoryGateLabel: string;
  targetArrival: string;
  cratesLoaded: number;
  crateLimit: number;
  ripeness: RipenessTier;
  stops: MockDriverStop[];
  qrPayload: string;
  redactionNote: string;
}

export const MOCK_DEMANDS: MockDemand[] = [
  {
    id: "dm-108",
    code: "DM-DN-108",
    productLine: "Puree Xoài Keo",
    cultivar: "Xoài Keo",
    factoryName: "Nhà máy Chế biến Thủ Đức",
    commune: "P. Linh Trung",
    district: "TP. Thủ Đức",
    province: "TP.HCM",
    targetKg: 3000,
    committedKg: 2740,
    minBrix: 12.5,
    maxDefectPct: 8,
    ripeness: "Chín mềm",
    windowLabel: "Ca sáng · 06:00–10:00",
    ttlLabel: "01:42",
    status: "matched",
    matchedLotCode: "LOT-DN-04",
    pipelineStep: 4,
    pipelineTotal: 6,
    maxHarvestToReceivingHours: null,
    crateExchangeAvailable: null,
  },
  {
    id: "dm-109",
    code: "DM-DN-109",
    productLine: "Nước ép Xoài Đài Loan",
    cultivar: "Xoài Đài Loan",
    factoryName: "Nhà máy Biên Hòa Agri",
    commune: "P. Long Bình",
    district: "TP. Biên Hòa",
    province: "Đồng Nai",
    targetKg: 2000,
    committedKg: 1400,
    minBrix: 13.0,
    maxDefectPct: 6,
    ripeness: "Hườm / Cứng",
    windowLabel: "Ca chiều · 13:30–17:00",
    ttlLabel: "01:42",
    status: "waiting_htx",
    matchedLotCode: "LOT-TG-02",
    pipelineStep: 3,
    pipelineTotal: 6,
    maxHarvestToReceivingHours: null,
    crateExchangeAvailable: true,
  },
  {
    id: "dm-110",
    code: "DM-DN-110",
    productLine: "Sấy dẻo Xoài Keo",
    cultivar: "Xoài Keo",
    factoryName: "Nhà máy Chế biến Thủ Đức",
    commune: "P. Linh Trung",
    district: "TP. Thủ Đức",
    province: "TP.HCM",
    targetKg: 1500,
    committedKg: 600,
    minBrix: 12.0,
    maxDefectPct: 10,
    ripeness: "Hườm / Cứng",
    windowLabel: "Ngày mai · 07:00–11:00",
    ttlLabel: "04:20",
    status: "matching",
    matchedLotCode: null,
    pipelineStep: 2,
    pipelineTotal: 6,
    maxHarvestToReceivingHours: null,
    crateExchangeAvailable: null,
  },
];

export const MOCK_MATCH_CANDIDATES: MockMatchCandidate[] = [
  {
    id: "cand-04",
    demandCode: "DM-DN-108",
    lotCode: "LOT-DN-04",
    coopName: "HTX Xoài Xuân Lộc",
    commune: "Xã Xuân Tâm",
    district: "H. Xuân Lộc",
    province: "Đồng Nai",
    cultivar: "Xoài Keo",
    ripeness: "Chín mềm",
    weightKg: 540,
    crates: 27,
    brix: 13.8,
    defectPct: 4.5,
    sampleN: 60,
    sampleTarget: 60,
    score: 94,
    verdict: "MATCH",
    acidLocked: true,
    dataVersion: 1,
    feederFeeVnd: 0,
    exceedsGapKg: 280,
    reason: "Đạt °Brix, đủ mẫu n=60/60, đã khóa nguyên lô ACID chờ HTX xác nhận.",
    pricePerKgVnd: 15000,
    estimatedFreightSharedVnd: 896250,
    estimatedFreightSoloVnd: 1500000,
    maxHarvestToReceivingHours: null,
    crateExchangeAvailable: null,
  },
  {
    id: "cand-07",
    demandCode: "DM-DN-108",
    lotCode: "LOT-DN-07",
    coopName: "Vựa Định Quán",
    commune: "Xã Phú Ngọc",
    district: "H. Định Quán",
    province: "Đồng Nai",
    cultivar: "Xoài Keo",
    ripeness: "Chín mềm",
    weightKg: 480,
    crates: 24,
    brix: 13.1,
    defectPct: 6.2,
    sampleN: 32,
    sampleTarget: 60,
    score: 78,
    verdict: "REVIEW",
    acidLocked: false,
    dataVersion: 1,
    feederFeeVnd: 150000,
    exceedsGapKg: 220,
    reason:
      "Cần xem lại: n=32/60 dưới ngưỡng Wilson, phát sinh +150.000đ trung chuyển và vượt 220 kg so với phần thiếu 260 kg.",
    pricePerKgVnd: 14500,
    estimatedFreightSharedVnd: 945000,
    estimatedFreightSoloVnd: 1480000,
    maxHarvestToReceivingHours: null,
    crateExchangeAvailable: null,
  },
  {
    id: "cand-09",
    demandCode: "DM-DN-108",
    lotCode: "LOT-DN-09",
    coopName: "HTX Thống Nhất",
    commune: "Xã Gia Kiệm",
    district: "H. Thống Nhất",
    province: "Đồng Nai",
    cultivar: "Xoài Keo",
    ripeness: "Chín mềm",
    weightKg: 620,
    crates: 31,
    brix: 10.9,
    defectPct: 9.8,
    sampleN: 48,
    sampleTarget: 60,
    score: 41,
    verdict: "BLOCKED",
    acidLocked: false,
    dataVersion: 2,
    feederFeeVnd: 0,
    exceedsGapKg: 360,
    reason:
      "FAIL: 10.9 °Brix < 12.5 ngưỡng tối thiểu; phiếu duyệt cũ đã vô hiệu do data_version +1.",
    pricePerKgVnd: 13200,
    estimatedFreightSharedVnd: 1020000,
    estimatedFreightSoloVnd: 1620000,
    maxHarvestToReceivingHours: null,
    crateExchangeAvailable: false,
  },
  {
    id: "cand-tg02",
    demandCode: "DM-DN-109",
    lotCode: "LOT-TG-02",
    coopName: "HTX Xoài Mỹ Lương",
    commune: "Xã Mỹ Lương",
    district: "H. Cái Bè",
    province: "Tiền Giang",
    cultivar: "Xoài Đài Loan",
    ripeness: "Hườm / Cứng",
    weightKg: 600,
    crates: 30,
    brix: 13.6,
    defectPct: 3.9,
    sampleN: 60,
    sampleTarget: 60,
    score: 91,
    verdict: "MATCH",
    acidLocked: false,
    dataVersion: 1,
    feederFeeVnd: 0,
    exceedsGapKg: 0,
    reason: "Khớp chính xác 600 kg thiếu cho ca chiều, đạt °Brix 13.6 và đổi sọt tại cổng.",
    pricePerKgVnd: 16500,
    estimatedFreightSharedVnd: 1120000,
    estimatedFreightSoloVnd: 1850000,
    maxHarvestToReceivingHours: null,
    crateExchangeAvailable: true,
  },
  {
    id: "cand-dn11",
    demandCode: "DM-DN-110",
    lotCode: "LOT-DN-11",
    coopName: "Vựa Long Khánh",
    commune: "Xã Bảo Quang",
    district: "TP. Long Khánh",
    province: "Đồng Nai",
    cultivar: "Xoài Keo",
    ripeness: "Hườm / Cứng",
    weightKg: 540,
    crates: 27,
    brix: 12.8,
    defectPct: 5.5,
    sampleN: 52,
    sampleTarget: 60,
    score: 86,
    verdict: "MATCH",
    acidLocked: false,
    dataVersion: 1,
    feederFeeVnd: 0,
    exceedsGapKg: 0,
    reason: "Đủ tiêu chuẩn sấy dẻo, độ chín phù hợp xếp 4 tầng sọt.",
    pricePerKgVnd: 14500,
    estimatedFreightSharedVnd: 860000,
    estimatedFreightSoloVnd: 1420000,
    maxHarvestToReceivingHours: null,
    crateExchangeAvailable: null,
  },
  {
    id: "cand-dn14",
    demandCode: "DM-DN-110",
    lotCode: "LOT-DN-14",
    coopName: "HTX Cẩm Mỹ",
    commune: "Xã Sông Ray",
    district: "H. Cẩm Mỹ",
    province: "Đồng Nai",
    cultivar: "Xoài Keo",
    ripeness: "Hườm / Cứng",
    weightKg: 380,
    crates: 19,
    brix: 12.2,
    defectPct: 7.4,
    sampleN: 40,
    sampleTarget: 60,
    score: 74,
    verdict: "REVIEW",
    acidLocked: false,
    dataVersion: 1,
    feederFeeVnd: 150000,
    exceedsGapKg: 0,
    reason: "Cần bổ sung 8 mẫu kiểm định để đạt ngưỡng Wilson n≥48.",
    pricePerKgVnd: 14000,
    estimatedFreightSharedVnd: 740000,
    estimatedFreightSoloVnd: 1290000,
    maxHarvestToReceivingHours: null,
    crateExchangeAvailable: null,
  },
];

export const MOCK_GROWER_OFFERS: MockGrowerOffer[] = [
  {
    id: "off-108",
    demandCode: "DM-DN-108",
    lotCode: "LOT-DN-04",
    factoryName: "Nhà máy Chế biến Thủ Đức",
    productLine: "Puree Xoài Keo",
    cultivar: "Xoài Keo",
    weightKg: 540,
    crates: 27,
    score: 94,
    grossValueVnd: 8100000,
    sharedFreightVnd: 896250,
    soloFreightVnd: 1500000,
    feederFeeVnd: 0,
    freightSavingVnd: 603750,
    ttlLabel: "01:42",
    status: "pending",
    receivingDate: "29/12/2026",
    maxHarvestToReceivingHours: null,
    crateExchangeAvailable: null,
  },
  {
    id: "off-042",
    demandCode: "DM-LK-042",
    lotCode: "LOT-DN-04",
    factoryName: "Nhà máy Biên Hòa Agri",
    productLine: "Nước cốt Xoài Keo",
    cultivar: "Xoài Keo",
    weightKg: 540,
    crates: 27,
    score: 72,
    grossValueVnd: 7830000,
    sharedFreightVnd: 1095000,
    soloFreightVnd: 1580000,
    feederFeeVnd: 150000,
    freightSavingVnd: 485000,
    ttlLabel: "03:15",
    status: "pending",
    receivingDate: "30/12/2026",
    maxHarvestToReceivingHours: null,
    crateExchangeAvailable: null,
  },
];

export const MOCK_HARVEST_SCHEDULES: MockHarvestSchedule[] = [
  {
    id: "hs-1",
    coopName: "HTX Xoài Xuân Lộc",
    commune: "Xã Xuân Tâm",
    district: "H. Xuân Lộc",
    province: "Đồng Nai",
    cultivar: "Xoài Keo",
    expectedDate: "30/12/2026",
    estimatedKg: 760,
    estimatedCrates: 38,
    ripeness: "Chín mềm",
    status: "ready",
    note: "Đang chờ gom chuyến ca sáng.",
  },
  {
    id: "hs-2",
    coopName: "HTX Xoài Xuân Lộc",
    commune: "Xã Xuân Hiệp",
    district: "H. Xuân Lộc",
    province: "Đồng Nai",
    cultivar: "Xoài Đài Loan",
    expectedDate: "02/01/2027",
    estimatedKg: 920,
    estimatedCrates: 46,
    ripeness: "Hườm / Cứng",
    status: "scheduled",
    note: "Đã đăng ký dự kiến thu hoạch.",
  },
  {
    id: "hs-3",
    coopName: "Vựa Định Quán",
    commune: "Xã Phú Ngọc",
    district: "H. Định Quán",
    province: "Đồng Nai",
    cultivar: "Xoài Keo",
    expectedDate: "04/01/2027",
    estimatedKg: 600,
    estimatedCrates: 30,
    ripeness: "Hườm / Cứng",
    status: "draft",
    note: "Cần cập nhật sản lượng sọt trước 1 ngày.",
  },
];

export const MOCK_REF_PRICES: MockRefPrice[] = [
  {
    id: "rp-1",
    cultivar: "Xoài Keo",
    grade: "Loại chế biến (Puree)",
    region: "Đồng Nai",
    minVndPerKg: 14000,
    maxVndPerKg: 15500,
    updatedAt: "28/12/2026",
    source: "Tham chiếu thu mua nội bộ",
  },
  {
    id: "rp-2",
    cultivar: "Xoài Đài Loan",
    grade: "Loại nước ép",
    region: "Tiền Giang",
    minVndPerKg: 15500,
    maxVndPerKg: 17000,
    updatedAt: "28/12/2026",
    source: "Tham chiếu thu mua nội bộ",
  },
  {
    id: "rp-3",
    cultivar: "Xoài Keo",
    grade: "Loại sấy dẻo",
    region: "Đồng Nai",
    minVndPerKg: 13500,
    maxVndPerKg: 14800,
    updatedAt: "27/12/2026",
    source: "Tham chiếu thu mua nội bộ",
  },
];

export const MOCK_SPECS: MockProcessorSpec[] = [
  {
    id: "spec-puree",
    productLine: "Puree Xoài Keo",
    cultivar: "Xoài Keo",
    minBrix: 12.5,
    maxDefectPct: 8,
    ripeness: "Chín mềm",
    crateWeightKg: 20,
    maxHarvestToReceivingHours: null,
    crateExchangeAvailable: null,
    active: true,
    updatedAt: "26/12/2026",
  },
  {
    id: "spec-juice",
    productLine: "Nước ép Xoài Đài Loan",
    cultivar: "Xoài Đài Loan",
    minBrix: 13.0,
    maxDefectPct: 6,
    ripeness: "Hườm / Cứng",
    crateWeightKg: 20,
    maxHarvestToReceivingHours: null,
    crateExchangeAvailable: true,
    active: true,
    updatedAt: "25/12/2026",
  },
  {
    id: "spec-dried",
    productLine: "Sấy dẻo Xoài Keo",
    cultivar: "Xoài Keo",
    minBrix: 12.0,
    maxDefectPct: 10,
    ripeness: "Hườm / Cứng",
    crateWeightKg: 20,
    maxHarvestToReceivingHours: null,
    crateExchangeAvailable: null,
    active: true,
    updatedAt: "24/12/2026",
  },
];

export const MOCK_INBOUND_TRUCKS: MockInboundTruck[] = [
  {
    id: "in-1",
    tripCode: "TRIP-2612-01",
    plateNumber: "60H-148.22",
    carrierName: "Vận tải Đông Nam",
    eta: "08:45",
    dock: "Cổng cân 1",
    lotCodes: ["LOT-DN-04", "LOT-DN-07", "LOT-DN-12"],
    cratesLoaded: 76,
    crateLimit: 84,
    totalKg: 1520,
    status: "approaching",
    note: "Đúng tải 3 tầng sọt chín mềm (76/84).",
  },
  {
    id: "in-2",
    tripCode: "TRIP-2612-03",
    plateNumber: "63C-092.41",
    carrierName: "Đội xe Tiền Giang",
    eta: "09:10",
    dock: "Cổng cân 2",
    lotCodes: ["LOT-TG-02"],
    cratesLoaded: 68,
    crateLimit: 112,
    totalKg: 1360,
    status: "at_gate",
    note: "Đang chờ KCS cổng quét QR chuyến.",
  },
  {
    id: "in-3",
    tripCode: "TRIP-2612-02",
    plateNumber: "60C-331.05",
    carrierName: "Vận tải Đông Nam",
    eta: "Tạm khóa",
    dock: "Chưa phân cổng",
    lotCodes: ["LOT-DN-09", "LOT-DN-11"],
    cratesLoaded: 85,
    crateLimit: 84,
    totalKg: 1700,
    status: "blocked",
    note: "Vượt giới hạn 84 sọt chín mềm (85/84) — khóa xuất bến.",
  },
];

export const MOCK_FACTORY_SETTLEMENTS: MockFactorySettlement[] = [
  {
    id: "fs-1",
    period: "27/12/2026",
    lotCode: "LOT-DN-02",
    tripCode: "TRIP-2612-00",
    coopName: "HTX Xoài Xuân Lộc",
    cultivar: "Xoài Keo",
    declaredKg: 640,
    netAcceptedKg: 628,
    rejectedPct: 1.9,
    fruitTotalVnd: 9420000,
    holdback10PctVnd: 0,
    co2eSavedKg: 48.2,
    status: "verified",
  },
  {
    id: "fs-2",
    period: "28/12/2026",
    lotCode: "LOT-DN-04",
    tripCode: "TRIP-2612-01",
    coopName: "HTX Xoài Xuân Lộc",
    cultivar: "Xoài Keo",
    declaredKg: 540,
    netAcceptedKg: 531,
    rejectedPct: 1.7,
    fruitTotalVnd: 7965000,
    holdback10PctVnd: 796500,
    co2eSavedKg: 41.5,
    status: "holdback",
  },
  {
    id: "fs-3",
    period: "28/12/2026",
    lotCode: "LOT-DN-09",
    tripCode: "TRIP-2612-02",
    coopName: "HTX Thống Nhất",
    cultivar: "Xoài Keo",
    declaredKg: 620,
    netAcceptedKg: 552,
    rejectedPct: 11.0,
    fruitTotalVnd: 7286400,
    holdback10PctVnd: 728640,
    co2eSavedKg: 29.0,
    status: "disputed",
  },
];

export const MOCK_GROWER_TRIPS: MockGrowerTrip[] = [
  {
    id: "gt-1",
    tripCode: "TRIP-2612-01",
    routeLabel: "Xuân Lộc → Định Quán → Thủ Đức",
    departureDate: "29/12/2026",
    pickupOrder: 1,
    vehicleLabel: "Xe 2T · 60H-148.22",
    lotCode: "LOT-DN-04",
    cratesUsed: 76,
    crateLimit: 84,
    ripeness: "Chín mềm",
    sharedFreightVnd: 896250,
    soloFreightVnd: 1500000,
    savingVnd: 603750,
    paymentStatus: "pending_transfer",
    status: "scheduled",
    blockReason: null,
  },
  {
    id: "gt-2",
    tripCode: "TRIP-2612-02",
    routeLabel: "Thống Nhất → Long Khánh → Thủ Đức",
    departureDate: "29/12/2026",
    pickupOrder: 2,
    vehicleLabel: "Xe 2T · 60C-331.05",
    lotCode: "LOT-DN-09",
    cratesUsed: 85,
    crateLimit: 84,
    ripeness: "Chín mềm",
    sharedFreightVnd: 980000,
    soloFreightVnd: 1620000,
    savingVnd: 640000,
    paymentStatus: "blocked",
    status: "hard_blocked",
    blockReason:
      "Vượt tải sọt chín mềm (85/84 sọt, tối đa 3 tầng × 28). Hệ thống không tự tách lô.",
  },
];

export const MOCK_CRATE_LEDGER: MockCrateEntry[] = [
  {
    id: "cr-1",
    date: "27/12/2026",
    tripCode: "TRIP-2612-00",
    counterparty: "Vận tải Đông Nam",
    issued: 32,
    returned: 32,
    balance: 0,
    status: "ok",
    note: "Hoàn trả đủ sọt xanh tại vựa.",
  },
  {
    id: "cr-2",
    date: "28/12/2026",
    tripCode: "TRIP-2612-01",
    counterparty: "Vận tải Đông Nam",
    issued: 27,
    returned: 0,
    balance: 27,
    status: "in_transit",
    note: "Sọt đang theo xe về cổng Thủ Đức.",
  },
  {
    id: "cr-3",
    date: "24/12/2026",
    tripCode: "TRIP-2612-08",
    counterparty: "Đội xe Tiền Giang",
    issued: 18,
    returned: 12,
    balance: 6,
    status: "overdue",
    note: "Còn thiếu 6 sọt chưa đối soát hồi vựa.",
  },
];

export const MOCK_GATE_INSPECTIONS: MockGateInspection[] = [
  {
    id: "gi-1",
    tripCode: "TRIP-2612-01",
    lotCode: "LOT-DN-04",
    coopName: "HTX Xoài Xuân Lộc",
    cultivar: "Xoài Keo",
    arrivedAt: "08:42",
    declaredKg: 540,
    weighedKg: 534,
    remoteBrix: 13.8,
    gateBrix: 13.6,
    remoteDefectPct: 4.5,
    gateDefectPct: 4.8,
    cratesReturned: 27,
    cratesExpected: 27,
    status: "passed",
  },
  {
    id: "gi-2",
    tripCode: "TRIP-2612-03",
    lotCode: "LOT-TG-02",
    coopName: "HTX Xoài Mỹ Lương",
    cultivar: "Xoài Đài Loan",
    arrivedAt: "09:10",
    declaredKg: 600,
    weighedKg: 0,
    remoteBrix: 13.6,
    gateBrix: 0,
    remoteDefectPct: 3.9,
    gateDefectPct: 0,
    cratesReturned: 0,
    cratesExpected: 30,
    status: "waiting_scale",
  },
  {
    id: "gi-3",
    tripCode: "TRIP-2612-02",
    lotCode: "LOT-DN-09",
    coopName: "HTX Thống Nhất",
    cultivar: "Xoài Keo",
    arrivedAt: "09:28",
    declaredKg: 620,
    weighedKg: 598,
    remoteBrix: 12.6,
    gateBrix: 10.9,
    remoteDefectPct: 6.2,
    gateDefectPct: 9.8,
    cratesReturned: 30,
    cratesExpected: 31,
    status: "flagged",
  },
];

export const MOCK_KCS_HISTORY: MockKcsHistoryEntry[] = [
  {
    id: "kh-1",
    lotCode: "LOT-DN-04",
    revision: "r1",
    coopName: "HTX Xoài Xuân Lộc",
    cultivar: "Xoài Keo",
    dataVersion: 1,
    action: "signed",
    actorName: "Trần Minh Khoa",
    at: "28/12/2026 14:15",
    sha256Short: "9f4c...b712",
    reason: "Đủ mẫu n=60/60, ký duyệt trước giờ cắt sổ 16:00.",
  },
  {
    id: "kh-2",
    lotCode: "LOT-DN-09",
    revision: "r1",
    coopName: "HTX Thống Nhất",
    cultivar: "Xoài Keo",
    dataVersion: 2,
    action: "voided_on_edit",
    actorName: "Hệ thống",
    at: "28/12/2026 15:08",
    sha256Short: "3a19...e40c",
    reason: "Bị hủy duyệt tự động do nhà vườn sửa khối lượng sau ký (data_version +1).",
  },
  {
    id: "kh-3",
    lotCode: "LOT-DN-07",
    revision: "r1",
    coopName: "Vựa Định Quán",
    cultivar: "Xoài Keo",
    dataVersion: 1,
    action: "superseded",
    actorName: "Lê Thu Hà",
    at: "28/12/2026 11:30",
    sha256Short: "7c22...a81d",
    reason: "Đã thay thế bằng phiếu r2 bổ sung mẫu đo °Brix.",
  },
];

export const MOCK_DISCREPANCIES: MockDiscrepancy[] = [
  {
    id: "dc-1",
    lotCode: "LOT-DN-04",
    tripCode: "TRIP-2612-01",
    cultivar: "Xoài Keo",
    metric: "°Brix",
    aiEstimate: "13.7",
    remoteKcs: "13.8",
    gateMeasured: "13.6",
    deltaLabel: "−0.2",
    severity: "ok",
    feedbackSent: false,
  },
  {
    id: "dc-2",
    lotCode: "LOT-DN-09",
    tripCode: "TRIP-2612-02",
    cultivar: "Xoài Keo",
    metric: "°Brix",
    aiEstimate: "12.8",
    remoteKcs: "12.6",
    gateMeasured: "10.9",
    deltaLabel: "−1.7",
    severity: "err",
    feedbackSent: true,
  },
  {
    id: "dc-3",
    lotCode: "LOT-DN-09",
    tripCode: "TRIP-2612-02",
    cultivar: "Xoài Keo",
    metric: "Tỷ lệ khuyết tật",
    aiEstimate: "6.0%",
    remoteKcs: "6.2%",
    gateMeasured: "9.8%",
    deltaLabel: "+3.6%",
    severity: "err",
    feedbackSent: false,
  },
  {
    id: "dc-4",
    lotCode: "LOT-DN-04",
    tripCode: "TRIP-2612-01",
    cultivar: "Xoài Keo",
    metric: "Khối lượng",
    aiEstimate: "—",
    remoteKcs: "540 kg",
    gateMeasured: "534 kg",
    deltaLabel: "−1.1%",
    severity: "warn",
    feedbackSent: false,
  },
];

export const MOCK_DISPUTES: MockDispute[] = [
  {
    id: "dp-1",
    code: "DISP-2612-01",
    lotCode: "LOT-DN-09",
    tripCode: "TRIP-2612-02",
    coopName: "HTX Thống Nhất",
    factoryName: "Nhà máy Chế biến Thủ Đức",
    cultivar: "Xoài Keo",
    holdbackVnd: 728640,
    status: "open",
    openedAt: "28/12/2026 10:15",
    kcsEvidence: {
      label: "KCS duyệt từ xa (r1)",
      weightKg: 620,
      brix: 12.6,
      defectPct: 6.2,
      signedAt: "28/12/2026 07:12",
    },
    epodEvidence: {
      label: "ePOD tài xế tại vựa",
      weightKg: 616,
      crates: 31,
      photoCount: 2,
      capturedAt: "28/12/2026 08:05",
    },
    gateEvidence: {
      label: "Nghiệm thu cổng xưởng",
      weightKg: 598,
      brix: 10.9,
      defectPct: 9.8,
      weighedAt: "28/12/2026 09:28",
    },
    resolutionNote: "Đang chờ biên bản đối chiếu mẫu lưu tại cổng 1.",
  },
  {
    id: "dp-2",
    code: "DISP-2612-02",
    lotCode: "LOT-DN-07",
    tripCode: "TRIP-2612-01",
    coopName: "Vựa Định Quán",
    factoryName: "Nhà máy Chế biến Thủ Đức",
    cultivar: "Xoài Keo",
    holdbackVnd: 432000,
    status: "reviewing",
    openedAt: "28/12/2026 11:40",
    kcsEvidence: {
      label: "KCS duyệt từ xa (r2)",
      weightKg: 480,
      brix: 13.1,
      defectPct: 6.2,
      signedAt: "28/12/2026 07:40",
    },
    epodEvidence: {
      label: "ePOD tài xế tại vựa",
      weightKg: 478,
      crates: 24,
      photoCount: 2,
      capturedAt: "28/12/2026 08:25",
    },
    gateEvidence: {
      label: "Nghiệm thu cổng xưởng",
      weightKg: 465,
      brix: 12.9,
      defectPct: 6.9,
      weighedAt: "28/12/2026 09:50",
    },
    resolutionNote: "Hao hụt cân 2.7% nằm sát ngưỡng kiểm tra.",
  },
  {
    id: "dp-3",
    code: "DISP-2612-03",
    lotCode: "LOT-TG-01",
    tripCode: "TRIP-2612-00",
    coopName: "HTX Xoài Mỹ Lương",
    factoryName: "Nhà máy Biên Hòa Agri",
    cultivar: "Xoài Đài Loan",
    holdbackVnd: 215000,
    status: "resolved",
    openedAt: "26/12/2026 16:10",
    kcsEvidence: {
      label: "KCS duyệt từ xa (r1)",
      weightKg: 400,
      brix: 13.5,
      defectPct: 4.1,
      signedAt: "26/12/2026 09:10",
    },
    epodEvidence: {
      label: "ePOD tài xế tại vựa",
      weightKg: 400,
      crates: 20,
      photoCount: 2,
      capturedAt: "26/12/2026 10:02",
    },
    gateEvidence: {
      label: "Nghiệm thu cổng xưởng",
      weightKg: 396,
      brix: 13.4,
      defectPct: 4.3,
      weighedAt: "26/12/2026 12:30",
    },
    resolutionNote: "Đã giải tỏa 100% tạm giữ sau đối soát phiếu cân.",
  },
];

export const MOCK_FEES: MockFeeRecord[] = [
  {
    id: "fee-1",
    tripCode: "TRIP-2612-01",
    lotCode: "LOT-DN-04",
    coopName: "HTX Xoài Xuân Lộc",
    soloBaselineVnd: 1500000,
    sharedFreightVnd: 896250,
    savingVnd: 603750,
    feeRatePct: 25,
    platformFeeVnd: 150938,
    baselineDocReady: true,
    status: "verified",
  },
  {
    id: "fee-2",
    tripCode: "TRIP-2612-01",
    lotCode: "LOT-DN-07",
    coopName: "Vựa Định Quán",
    soloBaselineVnd: null,
    sharedFreightVnd: 945000,
    savingVnd: null,
    feeRatePct: 25,
    platformFeeVnd: null,
    baselineDocReady: false,
    status: "awaiting_baseline",
  },
  {
    id: "fee-3",
    tripCode: "TRIP-2612-03",
    lotCode: "LOT-TG-02",
    coopName: "HTX Xoài Mỹ Lương",
    soloBaselineVnd: 1850000,
    sharedFreightVnd: 1120000,
    savingVnd: 730000,
    feeRatePct: 28,
    platformFeeVnd: 204400,
    baselineDocReady: true,
    status: "invoiced",
  },
];

export const MOCK_COMPLIANCE_ORGS: MockComplianceOrg[] = [
  {
    id: "org-1",
    name: "HTX Xoài Xuân Lộc",
    roleLabel: "Nhà vườn / HTX",
    province: "Đồng Nai",
    tt17Ready: true,
    flwReportedKg: 2180,
    rejectedPct30d: 1.8,
    sha256Valid: true,
    verified: true,
  },
  {
    id: "org-2",
    name: "HTX Thống Nhất",
    roleLabel: "Nhà vườn / HTX",
    province: "Đồng Nai",
    tt17Ready: true,
    flwReportedKg: 1540,
    rejectedPct30d: 6.4,
    sha256Valid: true,
    verified: true,
  },
  {
    id: "org-3",
    name: "HTX Xoài Mỹ Lương",
    roleLabel: "Nhà vườn / HTX",
    province: "Tiền Giang",
    tt17Ready: true,
    flwReportedKg: 1890,
    rejectedPct30d: 2.1,
    sha256Valid: true,
    verified: true,
  },
  {
    id: "org-4",
    name: "Nhà máy Chế biến Thủ Đức",
    roleLabel: "Nhà máy chế biến",
    province: "TP.HCM",
    tt17Ready: true,
    flwReportedKg: 5610,
    rejectedPct30d: 2.9,
    sha256Valid: true,
    verified: true,
  },
];

export const MOCK_AUDIT_LOGS: MockAuditLog[] = [
  {
    id: "al-1",
    at: "28/12/2026 15:08",
    actor: "Hệ thống",
    action: "Vô hiệu hóa phiếu r1 sau chỉnh sửa khối lượng",
    entity: "LOT-DN-09 (v2)",
    hashShort: "3a19...e40c",
    status: "warn",
  },
  {
    id: "al-2",
    at: "28/12/2026 14:15",
    actor: "Trần Minh Khoa (KCS)",
    action: "Ký xác nhận phiếu kiểm định SHA-256",
    entity: "LOT-DN-04 (r1)",
    hashShort: "9f4c...b712",
    status: "ok",
  },
  {
    id: "al-3",
    at: "28/12/2026 13:52",
    actor: "Hệ thống gom chuyến",
    action: "Chặn cứng xuất bến do vượt 84 sọt chín mềm",
    entity: "TRIP-2612-02 (85/84)",
    hashShort: "5d02...19fa",
    status: "warn",
  },
];

export const MOCK_CARRIER_TRIPS: MockCarrierTrip[] = [
  {
    id: "ct-1",
    tripCode: "TRIP-2612-01",
    vehiclePlate: "60H-148.22",
    driverName: "Nguyễn Văn Bình",
    routeLabel: "Xuân Lộc → Định Quán → Thủ Đức",
    stops: 3,
    cratesLoaded: 76,
    crateLimit: 84,
    totalFreightVnd: 2361250,
    collectedVnd: 1465000,
    epodDone: true,
    status: "awaiting_transfer",
  },
  {
    id: "ct-2",
    tripCode: "TRIP-2612-03",
    vehiclePlate: "63C-092.41",
    driverName: "Phạm Quốc Huy",
    routeLabel: "Cái Bè → Biên Hòa",
    stops: 1,
    cratesLoaded: 68,
    crateLimit: 112,
    totalFreightVnd: 1120000,
    collectedVnd: 1120000,
    epodDone: true,
    status: "completed",
  },
  {
    id: "ct-3",
    tripCode: "TRIP-2612-02",
    vehiclePlate: "60C-331.05",
    driverName: "Đặng Hữu Tâm",
    routeLabel: "Thống Nhất → Long Khánh → Thủ Đức",
    stops: 2,
    cratesLoaded: 85,
    crateLimit: 84,
    totalFreightVnd: 1890000,
    collectedVnd: 0,
    epodDone: false,
    status: "blocked",
  },
];

export const MOCK_CARRIER_VEHICLES: MockCarrierVehicle[] = [
  {
    id: "cv-1",
    plate: "60H-148.22",
    typeLabel: "Xe tải thùng kín 2T",
    maxCratesSoft: 84,
    maxCratesFirm: 112,
    payloadKg: 2000,
    cratesOnBoard: 76,
    activeTrip: "TRIP-2612-01",
    status: "active",
  },
  {
    id: "cv-2",
    plate: "63C-092.41",
    typeLabel: "Xe tải thùng bạt 2.5T",
    maxCratesSoft: 84,
    maxCratesFirm: 112,
    payloadKg: 2500,
    cratesOnBoard: 68,
    activeTrip: "TRIP-2612-03",
    status: "active",
  },
  {
    id: "cv-3",
    plate: "60C-331.05",
    typeLabel: "Xe tải thùng kín 2T",
    maxCratesSoft: 84,
    maxCratesFirm: 112,
    payloadKg: 2000,
    cratesOnBoard: 0,
    activeTrip: null,
    status: "idle",
  },
];

export const MOCK_PUBLIC_TRACE: MockPublicTrace = {
  code: "LOT-DN-04",
  tripCode: "TRIP-2612-01",
  cultivar: "Xoài Keo",
  gradeLabel: "Nguyên liệu chế biến Puree",
  areaLabel: "Xã Xuân Tâm, H. Xuân Lộc, Đồng Nai",
  weightKg: 540,
  crates: 27,
  ripeness: "Chín mềm",
  harvestDate: "28/12/2026",
  receivedDate: "29/12/2026",
  brix: 13.8,
  defectPct: 4.5,
  sha256Hash: "9f4c8d1a2e6b05c782d1f44e09b3217c4d11a8f0b712",
  verifiedAt: "28/12/2026 14:15",
  co2eSavedKg: 41.5,
  journey: [
    {
      step: "Khai báo lô tại điểm gom",
      location: "Xã Xuân Tâm, H. Xuân Lộc, Đồng Nai",
      at: "28/12/2026 09:20",
      status: "verified",
    },
    {
      step: "Kiểm định KCS từ xa (SHA-256)",
      location: "Kiểm soát chất lượng · Cổng xưởng",
      at: "28/12/2026 14:15",
      status: "verified",
    },
    {
      step: "Ghép chuyến vận chuyển",
      location: "Tuyến Đồng Nai → TP. Thủ Đức",
      at: "29/12/2026 06:00",
      status: "verified",
    },
    {
      step: "Nghiệm thu cổng nhà máy",
      location: "P. Linh Trung, TP. Thủ Đức, TP.HCM",
      at: "29/12/2026 08:45",
      status: "pending",
    },
  ],
  redactionNotice:
    "Hiển thị công khai Tầng 1: chỉ công bố địa bàn cấp xã/huyện/tỉnh; đã ẩn hoàn toàn họ tên, số điện thoại, giá mua, cước vận chuyển và ảnh chứng từ gốc.",
};

export const MOCK_DRIVER_TRIP: MockDriverTrip = {
  token: "TRIP-2612-01",
  tripCode: "TRIP-2612-01",
  vehiclePlate: "60H-148.22",
  factoryGateLabel: "Cổng cân 1 · Nhà máy Thủ Đức",
  targetArrival: "08:45 · 29/12/2026",
  cratesLoaded: 76,
  crateLimit: 84,
  ripeness: "Chín mềm",
  stops: [
    {
      order: 1,
      lotCode: "LOT-DN-04",
      coopName: "HTX Xoài Xuân Lộc",
      commune: "Xã Xuân Tâm",
      district: "H. Xuân Lộc",
      province: "Đồng Nai",
      crates: 27,
      weightKg: 540,
      bayTag: "Khoang A · Thẻ xanh",
      freightShareVnd: 896250,
      paymentState: "awaiting_vietqr",
      hasWeighTicketPhoto: false,
      hasTruckBedPhoto: false,
      mapsQuery: "10.9278,107.4012",
    },
    {
      order: 2,
      lotCode: "LOT-DN-07",
      coopName: "Vựa Định Quán",
      commune: "Xã Phú Ngọc",
      district: "H. Định Quán",
      province: "Đồng Nai",
      crates: 24,
      weightKg: 480,
      bayTag: "Khoang B · Thẻ vàng",
      freightShareVnd: 945000,
      paymentState: "paid",
      hasWeighTicketPhoto: true,
      hasTruckBedPhoto: true,
      mapsQuery: "11.1984,107.3596",
    },
    {
      order: 3,
      lotCode: "LOT-DN-12",
      coopName: "Vựa Long Khánh",
      commune: "Xã Bảo Quang",
      district: "TP. Long Khánh",
      province: "Đồng Nai",
      crates: 25,
      weightKg: 500,
      bayTag: "Khoang C · Thẻ trắng",
      freightShareVnd: 520000,
      paymentState: "paid",
      hasWeighTicketPhoto: true,
      hasTruckBedPhoto: true,
      mapsQuery: "10.9351,107.2432",
    },
  ],
  qrPayload: "UGLYFRUIT|TRIP|TRIP-2612-01|76/84",
  redactionNote:
    "Giao diện tài xế không đăng nhập: đã ẩn giá trái cây và phí dịch vụ nền tảng.",
};
