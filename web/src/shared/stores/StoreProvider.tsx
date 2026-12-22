"use client";

import * as React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { rootStore, RootStore } from "./RootStore";

const StoreContext = React.createContext<RootStore>(rootStore);

export function useRootStore(): RootStore {
  return React.useContext(StoreContext);
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            retry: 1,
          },
        },
      })
  );

  return (
    <StoreContext.Provider value={rootStore}>
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster position="top-right" richColors />
      </QueryClientProvider>
    </StoreContext.Provider>
  );
}
