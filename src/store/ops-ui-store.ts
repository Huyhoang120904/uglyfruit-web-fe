import { createStore } from "zustand/vanilla";

export type MatrixPreset = "all" | "awaiting_qa" | "puree_ready" | "signed";

export interface LotFilters {
  status: string;
  cultivar: string;
  search: string;
  matrixPreset: MatrixPreset;
}

export interface OpsUIState {
  sidebarCollapsed: boolean;
  selectedLotId: string | null;
  lotFilters: LotFilters;
  createDialogOpen: boolean;
  reserveLotId: string | null;
}

export interface OpsUIActions {
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setSelectedLotId: (lotId: string | null) => void;
  setLotFilters: (partial: Partial<LotFilters>) => void;
  resetLotFilters: () => void;
  setCreateDialogOpen: (open: boolean) => void;
  setReserveLotId: (lotId: string | null) => void;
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
  selectedLotId: null,
  lotFilters: defaultLotFilters,
  createDialogOpen: false,
  reserveLotId: null,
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
    setReserveLotId: (reserveLotId) => set({ reserveLotId }),
  }));
}
