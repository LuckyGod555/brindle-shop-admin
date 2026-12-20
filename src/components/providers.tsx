"use client";

import { ThemeProvider, useTheme } from "next-themes";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import { useStore } from "@/lib/store";

const HydratedContext = createContext(false);
/** False until persisted demo data has been loaded from localStorage. */
export const useHydrated = () => useContext(HydratedContext);

function StoreHydrator({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const finish = () => {
      useStore.getState().ensureSeeded();
      setHydrated(true);
    };
    const unsub = useStore.persist.onFinishHydration(finish);
    void useStore.persist.rehydrate();
    if (useStore.persist.hasHydrated()) finish();
    return unsub;
  }, []);
  return <HydratedContext.Provider value={hydrated}>{children}</HydratedContext.Provider>;
}

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return <Toaster richColors closeButton position="bottom-right" theme={resolvedTheme === "dark" ? "dark" : "light"} />;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <StoreHydrator>{children}</StoreHydrator>
      <ThemedToaster />
    </ThemeProvider>
  );
}
