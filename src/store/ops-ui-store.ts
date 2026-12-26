import { createStore } from "zustand/vanilla";

export type UserRole =
  | "grower"
  | "qa_reviewer"
  | "dispatcher"
  | "buyer"
  | "gate_receiver"
  | "driver_token"
  | "admin";

export const ROLE_LABELS: Record<UserRole, string> = {
  grower: "Nhà vườn / HTX",
  qa_reviewer: "Kiểm định QA",
  dispatcher: "Điều phối vận tải",
  buyer: "Nhà máy thu mua",
  gate_receiver: "Cổng nhận hàng",
  driver_token: "Tài xế (Token)",
  admin: "Quản trị hệ thống",
};

export const ALL_USER_ROLES: UserRole[] = [
  "dispatcher",
  "qa_reviewer",
  "grower",
  "buyer",
  "gate_receiver",
  "driver_token",
  "admin",
];

export type MatrixPreset = "all" | "puree_ready" | "urgent";

export interface LotFilters {
  status: string;
  cultivar: string;
  search: string;
  matrixPreset: MatrixPreset;
}

export interface OpsUIState {
  sidebarCollapsed: boolean;
  activeRolePreview: UserRole;
  selectedLotId: string | null;
  lotFilters: LotFilters;
  createDialogOpen: boolean;
}

export interface OpsUIActions {
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setActiveRolePreview: (role: UserRole) => void;
  setSelectedLotId: (lotId: string | null) => void;
  setLotFilters: (partial: Partial<LotFilters>) => void;
  resetLotFilters: () => void;
  setCreateDialogOpen: (open: boolean) => void;
}

export type OpsUIStore = OpsUIState & OpsUIActions;

export const defaultLotFilters: LotFilters = {
  status: "all",
  cultivar: "all",
  search: "",
  matrixPreset: "all",
};

export const defaultOpsUIState: OpsUIState = {
  sidebarCollapsed: false,
  activeRolePreview: "qa_reviewer",
  selectedLotId: null,
  lotFilters: defaultLotFilters,
  createDialogOpen: false,
};

export function createOpsUIStore(initState: Partial<OpsUIState> = {}) {
  return createStore<OpsUIStore>()((set) => ({
    ...defaultOpsUIState,
    ...initState,
    lotFilters: {
      ...defaultLotFilters,
      ...initState.lotFilters,
    },
    setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
    toggleSidebar: () =>
      set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
    setActiveRolePreview: (activeRolePreview) => set({ activeRolePreview }),
    setSelectedLotId: (selectedLotId) => set({ selectedLotId }),
    setLotFilters: (partial) =>
      set((state) => ({
        lotFilters: {
          ...state.lotFilters,
          ...partial,
        },
      })),
    resetLotFilters: () => set({ lotFilters: defaultLotFilters }),
    setCreateDialogOpen: (createDialogOpen) => set({ createDialogOpen }),
  }));
}
