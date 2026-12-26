"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import {
  createOpsUIStore,
  type OpsUIState,
  type OpsUIStore,
} from "@/store/ops-ui-store";

export type OpsUIStoreApi = ReturnType<typeof createOpsUIStore>;

const OpsUIStoreContext = createContext<OpsUIStoreApi | undefined>(undefined);

export interface OpsUIStoreProviderProps {
  children: ReactNode;
  initialState?: Partial<OpsUIState>;
}

export function OpsUIStoreProvider({
  children,
  initialState,
}: OpsUIStoreProviderProps) {
  // Khởi tạo store theo từng cây React (an toàn SSR cho App Router, tránh chia sẻ chéo request)
  // dùng lazy useState thay cho useRef.current trong render để tuân thủ React 19 react-hooks/refs
  const [store] = useState<OpsUIStoreApi>(() => createOpsUIStore(initialState));

  return (
    <OpsUIStoreContext.Provider value={store}>
      {children}
    </OpsUIStoreContext.Provider>
  );
}

export function useOpsUIStore<T>(selector: (store: OpsUIStore) => T): T {
  const store = useContext(OpsUIStoreContext);
  if (!store) {
    throw new Error(
      "useOpsUIStore phải được gọi bên trong <OpsUIStoreProvider>.",
    );
  }
  return useStore(store, selector);
}
